import {useEffect, useRef, useCallback, useState} from 'react';

/**
 * Anti-Cheat Monitoring System
 * Tracks suspicious behavior and enforces restrictions during coding tests
 * Uses React state for live violation updates
 */
const useAntiCheatMonitor=({enabled=false, onViolation, strictMode=false}) =>
{
    // Use state for violations to trigger live updates
    const [violations, setViolations]=useState({
        tabSwitches: 0,
        focusLosses: 0,
        pasteAttempts: 0,
        devToolsAttempts: 0,
        rightClickAttempts: 0,
        fullscreenExits: 0,
        copyAttempts: 0
    });

    const metricsRef=useRef({
        startTime: Date.now(),
        lastActivity: Date.now(),
        inactivePeriods: [],
        typingSpeed: [],
        totalKeystrokes: 0
    });

    const isFullscreenRef=useRef(false);

    // Report violation to parent component with live state updates
    const reportViolation=useCallback((type, details) =>
    {
        setViolations(prev =>
        {
            const updated={
                ...prev,
                [type]: (prev[type]||0)+1
            };

            const violation={
                type,
                count: updated[type],
                timestamp: Date.now(),
                details,
                allViolations: {...updated}
            };

            console.warn('[Anti-Cheat]', violation);

            if (onViolation)
            {
                onViolation(violation);
            }

            return updated;
        });

        // In strict mode, take immediate action (checked in separate useEffect)
    }, [onViolation]);

    // Monitor violations and trigger actions in strict mode
    useEffect(() =>
    {
        if (!enabled||!strictMode) return;

        if (violations.tabSwitches>3)
        {
            alert('Too many tab switches detected. Test will be auto-submitted.');
        }
        if (violations.pasteAttempts>5)
        {
            alert('Excessive paste attempts detected. Test will be auto-submitted.');
        }
    }, [violations, enabled, strictMode]);

    // 1. Tab and Focus Control
    useEffect(() =>
    {
        if (!enabled) return;

        const handleVisibilityChange=() =>
        {
            if (document.hidden)
            {
                reportViolation('tabSwitches', {
                    action: 'tab_hidden',
                    timestamp: Date.now()
                });
            }
        };

        const handleBlur=() =>
        {
            // Don't count as violation if focus moved to another element within our app
            // Use setTimeout to check where focus went after the blur event
            setTimeout(() => {
                const activeEl = document.activeElement;
                const isStillInApp = activeEl && document.querySelector('.App')?.contains(activeEl);
                if (!isStillInApp && !document.hasFocus()) {
                    reportViolation('focusLosses', {
                        action: 'window_blur',
                        timestamp: Date.now()
                    });
                    metricsRef.current.inactivePeriods.push({
                        start: Date.now()
                    });
                }
            }, 100);
        };

        const handleFocus=() =>
        {
            const periods=metricsRef.current.inactivePeriods;
            if (periods.length>0)
            {
                const lastPeriod=periods[periods.length-1];
                if (!lastPeriod.end)
                {
                    lastPeriod.end=Date.now();
                    lastPeriod.duration=lastPeriod.end-lastPeriod.start;
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleBlur);
        window.addEventListener('focus', handleFocus);

        return () =>
        {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('focus', handleFocus);
        };
    }, [enabled, reportViolation]);

    // 2. Fullscreen Enforcement
    useEffect(() =>
    {
        if (!enabled) return;

        const handleFullscreenChange=() =>
        {
            const isNowFullscreen=document.fullscreenElement!==null;
            isFullscreenRef.current=isNowFullscreen;

            if (!isNowFullscreen&&strictMode)
            {
                reportViolation('fullscreenExits', {
                    action: 'fullscreen_exited'
                });
                alert('Please return to fullscreen mode to continue the test.');
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);

        return () =>
        {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
        };
    }, [enabled, strictMode, reportViolation]);

    // 3. Keyboard Restrictions
    useEffect(() =>
    {
        if (!enabled) return;

        const handleKeyDown=(e) =>
        {
            metricsRef.current.lastActivity=Date.now();
            metricsRef.current.totalKeystrokes++;

            // Track typing speed (keystrokes per second)
            const now=Date.now();
            metricsRef.current.typingSpeed.push(now);
            // Keep only last 10 seconds of data
            metricsRef.current.typingSpeed=metricsRef.current.typingSpeed.filter(
                time => now-time<10000
            );

            // Disable dangerous keyboard shortcuts
            if (e.ctrlKey||e.metaKey)
            {
                // Copy attempt
                if (e.key==='c'||e.key==='C')
                {
                    if (strictMode)
                    {
                        e.preventDefault();
                        reportViolation('copyAttempts', {
                            key: 'Ctrl+C',
                            prevented: true
                        });
                    }
                }

                // Paste attempt
                if (e.key==='v'||e.key==='V')
                {
                    if (strictMode)
                    {
                        e.preventDefault();
                        reportViolation('pasteAttempts', {
                            key: 'Ctrl+V',
                            prevented: true
                        });
                    }
                }

                // New tab
                if (e.key==='t'||e.key==='T')
                {
                    e.preventDefault();
                    reportViolation('tabSwitches', {
                        key: 'Ctrl+T',
                        prevented: true
                    });
                }

                // New window
                if (e.key==='n'||e.key==='N')
                {
                    e.preventDefault();
                    reportViolation('tabSwitches', {
                        key: 'Ctrl+N',
                        prevented: true
                    });
                }

                // DevTools shortcuts
                if (e.shiftKey&&(e.key==='i'||e.key==='I'||e.key==='j'||e.key==='J'||e.key==='c'||e.key==='C'))
                {
                    e.preventDefault();
                    reportViolation('devToolsAttempts', {
                        key: `Ctrl+Shift+${e.key.toUpperCase()}`,
                        prevented: true
                    });
                }
            }

            // F12 (DevTools)
            if (e.key==='F12')
            {
                e.preventDefault();
                reportViolation('devToolsAttempts', {
                    key: 'F12',
                    prevented: true
                });
            }

            // Prevent Ctrl+U (view source)
            if ((e.ctrlKey||e.metaKey)&&e.key==='u')
            {
                e.preventDefault();
                reportViolation('devToolsAttempts', {
                    key: 'Ctrl+U',
                    prevented: true
                });
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () =>
        {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [enabled, strictMode, reportViolation]);

    // 4. Clipboard Monitoring
    useEffect(() =>
    {
        if (!enabled) return;

        const handlePaste=(e) =>
        {
            reportViolation('pasteAttempts', {
                length: e.clipboardData?.getData('text')?.length||0,
                timestamp: Date.now()
            });

            // Note: Blocking is handled by useEffect monitoring violations state
        };

        const handleCopy=(e) =>
        {
            if (strictMode)
            {
                // In strict mode, we can prevent copying
                reportViolation('copyAttempts', {
                    prevented: true,
                    timestamp: Date.now()
                });
            }
        };

        document.addEventListener('paste', handlePaste);
        document.addEventListener('copy', handleCopy);

        return () =>
        {
            document.removeEventListener('paste', handlePaste);
            document.removeEventListener('copy', handleCopy);
        };
    }, [enabled, strictMode, reportViolation]);

    // 5. Mouse Restrictions
    useEffect(() =>
    {
        if (!enabled) return;

        const handleContextMenu=(e) =>
        {
            if (strictMode)
            {
                e.preventDefault();
                reportViolation('rightClickAttempts', {
                    x: e.clientX,
                    y: e.clientY,
                    prevented: true
                });
            }
        };

        const handleMouseMove=() =>
        {
            metricsRef.current.lastActivity=Date.now();
        };

        document.addEventListener('contextmenu', handleContextMenu);
        document.addEventListener('mousemove', handleMouseMove);

        return () =>
        {
            document.removeEventListener('contextmenu', handleContextMenu);
            document.removeEventListener('mousemove', handleMouseMove);
        };
    }, [enabled, strictMode, reportViolation]);

    // 6. DevTools Detection
    useEffect(() =>
    {
        if (!enabled) return;

        let devtoolsOpen=false;
        const threshold=160;

        const detectDevTools=() =>
        {
            const widthThreshold=window.outerWidth-window.innerWidth>threshold;
            const heightThreshold=window.outerHeight-window.innerHeight>threshold;

            if ((widthThreshold||heightThreshold)&&!devtoolsOpen)
            {
                devtoolsOpen=true;
                reportViolation('devToolsAttempts', {
                    action: 'devtools_opened',
                    dimensions: {
                        outerWidth: window.outerWidth,
                        innerWidth: window.innerWidth,
                        outerHeight: window.outerHeight,
                        innerHeight: window.innerHeight
                    }
                });

                if (strictMode)
                {
                    alert('Developer tools detected! Please close them to continue.');
                }
            } else if (!widthThreshold&&!heightThreshold&&devtoolsOpen)
            {
                devtoolsOpen=false;
            }
        };

        const interval=setInterval(detectDevTools, 1000);

        return () => clearInterval(interval);
    }, [enabled, strictMode, reportViolation]);

    // 7. Disable text selection in strict mode
    useEffect(() =>
    {
        if (!enabled||!strictMode) return;

        const style=document.createElement('style');
        style.innerHTML=`
            * {
                -webkit-user-select: none !important;
                -moz-user-select: none !important;
                -ms-user-select: none !important;
                user-select: none !important;
            }
            textarea, input, .monaco-editor {
                -webkit-user-select: text !important;
                -moz-user-select: text !important;
                -ms-user-select: text !important;
                user-select: text !important;
            }
        `;
        document.head.appendChild(style);

        return () =>
        {
            document.head.removeChild(style);
        };
    }, [enabled, strictMode]);

    // Helper functions
    const enterFullscreen=useCallback(() =>
    {
        if (document.documentElement.requestFullscreen)
        {
            document.documentElement.requestFullscreen().catch(err =>
            {
                console.error('Failed to enter fullscreen:', err);
            });
        }
    }, []);

    const exitFullscreen=useCallback(() =>
    {
        if (document.exitFullscreen)
        {
            document.exitFullscreen();
        }
    }, []);

    const getViolations=useCallback(() =>
    {
        return {...violations};
    }, [violations]);

    const getMetrics=useCallback(() =>
    {
        const now=Date.now();
        const sessionDuration=now-metricsRef.current.startTime;
        const inactiveTime=metricsRef.current.inactivePeriods.reduce(
            (sum, period) => sum+(period.duration||0),
            0
        );
        const typingSpeed=metricsRef.current.typingSpeed.length; // keystrokes in last 10s

        return {
            sessionDuration,
            totalKeystrokes: metricsRef.current.totalKeystrokes,
            inactiveTime,
            inactivePeriods: metricsRef.current.inactivePeriods.length,
            currentTypingSpeed: typingSpeed,
            lastActivity: metricsRef.current.lastActivity
        };
    }, []);

    const getTotalViolations=useCallback(() =>
    {
        return Object.values(violations).reduce((sum, count) => sum+count, 0);
    }, [violations]);

    return {
        violations,
        getViolations,
        getMetrics,
        getTotalViolations,
        enterFullscreen,
        exitFullscreen,
        isFullscreen: isFullscreenRef.current
    };
};

export default useAntiCheatMonitor;
