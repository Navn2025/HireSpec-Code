const {v4: uuidv4}=require('uuid');

/**
 * Session Manager for Anti-Cheat System
 * Tracks user sessions, submissions, and violations
 */
class SessionManager
{
    constructor()
    {
        // In-memory storage (in production, use Redis or database)
        this.sessions=new Map();
        this.submissions=new Map();
    }

    /**
     * Create a new test session
     */
    createSession({userId='anonymous', problemId, timeLimit=null, maxSubmissions=10})
    {
        const sessionId=uuidv4();

        const session={
            sessionId,
            userId,
            problemId,
            startTime: Date.now(),
            endTime: null,
            timeLimit, // in milliseconds
            maxSubmissions,
            status: 'active', // active, completed, terminated
            violations: {
                tabSwitches: 0,
                focusLosses: 0,
                pasteAttempts: 0,
                devToolsAttempts: 0,
                rightClickAttempts: 0,
                fullscreenExits: 0,
                copyAttempts: 0,
                suspiciousBehavior: 0
            },
            metrics: {
                totalKeystrokes: 0,
                inactiveTime: 0,
                averageTypingSpeed: 0,
                lastActivity: Date.now()
            },
            submissionCount: 0,
            submissions: [],
            warnings: [],
            flags: []
        };

        this.sessions.set(sessionId, session);
        return session;
    }

    /**
     * Get session by ID
     */
    getSession(sessionId)
    {
        return this.sessions.get(sessionId);
    }

    /**
     * Update session violations
     */
    recordViolation(sessionId, violationType, details={})
    {
        const session=this.sessions.get(sessionId);
        if (!session)
        {
            throw new Error('Session not found');
        }

        if (session.violations.hasOwnProperty(violationType))
        {
            session.violations[violationType]++;
        }

        // Add to warnings
        session.warnings.push({
            type: violationType,
            timestamp: Date.now(),
            details
        });

        // Check for termination conditions
        const totalViolations=Object.values(session.violations).reduce((sum, count) => sum+count, 0);

        if (totalViolations>20)
        {
            session.flags.push({
                type: 'excessive_violations',
                severity: 'critical',
                timestamp: Date.now(),
                message: 'Too many violations detected'
            });
            this.terminateSession(sessionId, 'excessive_violations');
        }

        return session;
    }

    /**
     * Update session metrics
     */
    updateMetrics(sessionId, metrics)
    {
        const session=this.sessions.get(sessionId);
        if (!session)
        {
            throw new Error('Session not found');
        }

        session.metrics={...session.metrics, ...metrics};
        session.metrics.lastActivity=Date.now();

        return session;
    }

    /**
     * Record a code submission
     */
    recordSubmission(sessionId, {code, language, result, executionTime})
    {
        const session=this.sessions.get(sessionId);
        if (!session)
        {
            throw new Error('Session not found');
        }

        // Check if session is still active
        if (session.status!=='active')
        {
            throw new Error(`Session is ${session.status}. Cannot submit.`);
        }

        // Check submission limit
        if (session.submissionCount>=session.maxSubmissions)
        {
            session.flags.push({
                type: 'submission_limit_exceeded',
                severity: 'high',
                timestamp: Date.now()
            });
            throw new Error('Maximum submissions exceeded');
        }

        // Check time limit
        if (session.timeLimit)
        {
            const elapsed=Date.now()-session.startTime;
            if (elapsed>session.timeLimit)
            {
                this.terminateSession(sessionId, 'time_limit_exceeded');
                throw new Error('Time limit exceeded');
            }
        }

        const submission={
            submissionId: uuidv4(),
            sessionId,
            timestamp: Date.now(),
            code,
            language,
            codeLength: code.length,
            result,
            executionTime,
            timeSinceStart: Date.now()-session.startTime
        };

        session.submissionCount++;
        session.submissions.push(submission);

        // Store submission
        this.submissions.set(submission.submissionId, submission);

        // Detect suspicious patterns
        this.detectSuspiciousPatterns(session);

        return {session, submission};
    }

    /**
     * Detect suspicious submission patterns
     */
    detectSuspiciousPatterns(session)
    {
        const submissions=session.submissions;

        if (submissions.length<2) return;

        const lastSubmission=submissions[submissions.length-1];
        const previousSubmission=submissions[submissions.length-2];

        // Check for suspiciously fast submission
        const timeBetween=lastSubmission.timestamp-previousSubmission.timestamp;
        if (timeBetween<5000)
        { // Less than 5 seconds
            session.flags.push({
                type: 'rapid_submission',
                severity: 'medium',
                timestamp: Date.now(),
                details: {timeBetween}
            });
        }

        // Check for identical submissions
        if (lastSubmission.code===previousSubmission.code)
        {
            session.flags.push({
                type: 'duplicate_submission',
                severity: 'low',
                timestamp: Date.now()
            });
        }

        // Check for sudden perfect solution
        if (previousSubmission.result?.hasError&&!lastSubmission.result?.hasError)
        {
            const codeChangeMagnitude=Math.abs(
                lastSubmission.codeLength-previousSubmission.codeLength
            );

            if (codeChangeMagnitude>100&&timeBetween<30000)
            {
                session.flags.push({
                    type: 'sudden_perfect_solution',
                    severity: 'high',
                    timestamp: Date.now(),
                    details: {
                        timeBetween,
                        codeChangeMagnitude
                    }
                });
                session.violations.suspiciousBehavior++;
            }
        }
    }

    /**
     * Apply submission cooldown
     */
    checkSubmissionCooldown(sessionId, cooldownMs=3000)
    {
        const session=this.sessions.get(sessionId);
        if (!session)
        {
            throw new Error('Session not found');
        }

        if (session.submissions.length===0)
        {
            return {allowed: true};
        }

        const lastSubmission=session.submissions[session.submissions.length-1];
        const timeSinceLastSubmission=Date.now()-lastSubmission.timestamp;

        if (timeSinceLastSubmission<cooldownMs)
        {
            return {
                allowed: false,
                remainingTime: cooldownMs-timeSinceLastSubmission,
                message: `Please wait ${Math.ceil((cooldownMs-timeSinceLastSubmission)/1000)}s before submitting again`
            };
        }

        return {allowed: true};
    }

    /**
     * Terminate session
     */
    terminateSession(sessionId, reason='manual')
    {
        const session=this.sessions.get(sessionId);
        if (!session)
        {
            throw new Error('Session not found');
        }

        session.status='terminated';
        session.endTime=Date.now();
        session.terminationReason=reason;

        return session;
    }

    /**
     * Complete session normally
     */
    completeSession(sessionId)
    {
        const session=this.sessions.get(sessionId);
        if (!session)
        {
            throw new Error('Session not found');
        }

        session.status='completed';
        session.endTime=Date.now();

        return session;
    }

    /**
     * Get session summary
     */
    getSessionSummary(sessionId)
    {
        const session=this.sessions.get(sessionId);
        if (!session)
        {
            throw new Error('Session not found');
        }

        const duration=(session.endTime||Date.now())-session.startTime;
        const totalViolations=Object.values(session.violations).reduce((sum, count) => sum+count, 0);
        const highSeverityFlags=session.flags.filter(f => f.severity==='high'||f.severity==='critical').length;

        return {
            sessionId: session.sessionId,
            userId: session.userId,
            problemId: session.problemId,
            duration,
            status: session.status,
            submissionCount: session.submissionCount,
            totalViolations,
            violations: session.violations,
            highSeverityFlags,
            flags: session.flags,
            terminationReason: session.terminationReason,
            trustScore: this.calculateTrustScore(session)
        };
    }

    /**
     * Calculate trust score (0-100)
     */
    calculateTrustScore(session)
    {
        let score=100;

        // Deduct for violations
        score-=session.violations.tabSwitches*3;
        score-=session.violations.focusLosses*2;
        score-=session.violations.pasteAttempts*5;
        score-=session.violations.devToolsAttempts*10;
        score-=session.violations.suspiciousBehavior*15;

        // Deduct for flags
        const criticalFlags=session.flags.filter(f => f.severity==='critical').length;
        const highFlags=session.flags.filter(f => f.severity==='high').length;
        const mediumFlags=session.flags.filter(f => f.severity==='medium').length;

        score-=criticalFlags*20;
        score-=highFlags*10;
        score-=mediumFlags*5;

        return Math.max(0, Math.min(100, score));
    }

    /**
     * Clean up old sessions (call periodically)
     */
    cleanupOldSessions(maxAgeMs=24*60*60*1000)
    { // 24 hours
        const now=Date.now();
        let cleaned=0;

        for (const [sessionId, session] of this.sessions.entries())
        {
            const age=now-session.startTime;
            if (age>maxAgeMs&&session.status!=='active')
            {
                this.sessions.delete(sessionId);
                cleaned++;
            }
        }

        return cleaned;
    }
}

// Export singleton instance
module.exports=new SessionManager();
