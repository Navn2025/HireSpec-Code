import React from 'react';
import './LiveViolationCounter.css';

/**
 * Live Violation Counter Component
 * Displays real-time violation counts with visual indicators
 */
const LiveViolationCounter=({violations, totalViolations, metrics, compact}) =>
{
    const getViolationColor=(count) =>
    {
        if (count===0) return '#43e97b'; // Green
        if (count<=3) return '#ffc107'; // Yellow
        if (count<=7) return '#ff9800'; // Orange
        return '#ff5252'; // Red
    };

    const getTrustLevel=() =>
    {
        if (totalViolations===0) return {text: 'Excellent', color: '#43e97b'};
        if (totalViolations<=5) return {text: 'Good', color: '#ffc107'};
        if (totalViolations<=10) return {text: 'Fair', color: '#ff9800'};
        if (totalViolations<=15) return {text: 'Poor', color: '#ff6b6b'};
        return {text: 'Critical', color: '#ff5252'};
    };

    const trustLevel=getTrustLevel();

    // Compact mode for header display
    if (compact)
    {
        return (
            <div className="violation-counter-compact">
                <div
                    className="trust-badge-compact"
                    style={{backgroundColor: trustLevel.color}}
                >
                    {totalViolations}
                </div>
                <span className="trust-text-compact" style={{color: trustLevel.color}}>
                    {trustLevel.text}
                </span>
            </div>
        );
    }

    return (
        <div className="live-violation-counter">
            <div className="trust-indicator">
                <div
                    className="trust-circle"
                    style={{backgroundColor: trustLevel.color}}
                >
                    {totalViolations}
                </div>
                <div className="trust-text">
                    <span className="trust-label">Trust Level</span>
                    <span
                        className="trust-value"
                        style={{color: trustLevel.color}}
                    >
                        {trustLevel.text}
                    </span>
                </div>
            </div>

            <div className="violation-grid">
                {Object.entries(violations).map(([type, count]) =>
                {
                    const displayName=type
                        .replace(/([A-Z])/g, ' $1')
                        .replace(/^./, str => str.toUpperCase());

                    return (
                        <div
                            key={type}
                            className="violation-item"
                            style={{borderLeftColor: getViolationColor(count)}}
                        >
                            <span className="violation-name">{displayName}</span>
                            <span
                                className="violation-count"
                                style={{color: getViolationColor(count)}}
                            >
                                {count}
                            </span>
                        </div>
                    );
                })}
            </div>

            {metrics&&(
                <div className="metrics-summary">
                    <div className="metric-item">
                        <span className="metric-icon">⌨️</span>
                        <span className="metric-value">{metrics.totalKeystrokes}</span>
                        <span className="metric-label">Keystrokes</span>
                    </div>
                    <div className="metric-item">
                        <span className="metric-icon">⏱️</span>
                        <span className="metric-value">
                            {Math.floor(metrics.sessionDuration/60000)}:
                            {String(Math.floor((metrics.sessionDuration%60000)/1000)).padStart(2, '0')}
                        </span>
                        <span className="metric-label">Session Time</span>
                    </div>
                    <div className="metric-item">
                        <span className="metric-icon">💤</span>
                        <span className="metric-value">{Math.round(metrics.inactiveTime/1000)}s</span>
                        <span className="metric-label">Inactive</span>
                    </div>
                    <div className="metric-item">
                        <span className="metric-icon">⚡</span>
                        <span className="metric-value">{metrics.currentTypingSpeed}</span>
                        <span className="metric-label">Keys/10s</span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LiveViolationCounter;
