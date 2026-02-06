const express=require('express');
const router=express.Router();
const sessionManager=require('../services/sessionManager');

/**
 * Create a new test session
 * POST /session/create
 */
router.post('/create', async (req, res) =>
{
    try
    {
        const {userId, problemId, timeLimit, maxSubmissions}=req.body;

        const session=sessionManager.createSession({
            userId: userId||'anonymous',
            problemId: problemId||'default',
            timeLimit, // in milliseconds
            maxSubmissions: maxSubmissions||10
        });

        res.json({
            success: true,
            session: {
                sessionId: session.sessionId,
                startTime: session.startTime,
                timeLimit: session.timeLimit,
                maxSubmissions: session.maxSubmissions
            }
        });
    } catch (error)
    {
        console.error('Session creation error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create session',
            message: error.message
        });
    }
});

/**
 * Get session details
 * GET /session/:sessionId
 */
router.get('/:sessionId', async (req, res) =>
{
    try
    {
        const {sessionId}=req.params;
        const session=sessionManager.getSession(sessionId);

        if (!session)
        {
            return res.status(404).json({
                success: false,
                error: 'Session not found'
            });
        }

        res.json({
            success: true,
            session
        });
    } catch (error)
    {
        console.error('Get session error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get session',
            message: error.message
        });
    }
});

/**
 * Record a violation
 * POST /session/violation
 */
router.post('/violation', async (req, res) =>
{
    try
    {
        const {sessionId, violationType, details}=req.body;

        if (!sessionId||!violationType)
        {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields',
                message: 'sessionId and violationType are required'
            });
        }

        const session=sessionManager.recordViolation(sessionId, violationType, details);

        res.json({
            success: true,
            violations: session.violations,
            totalViolations: Object.values(session.violations).reduce((sum, count) => sum+count, 0),
            status: session.status
        });
    } catch (error)
    {
        console.error('Record violation error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to record violation',
            message: error.message
        });
    }
});

/**
 * Update session metrics
 * POST /session/metrics
 */
router.post('/metrics', async (req, res) =>
{
    try
    {
        const {sessionId, metrics}=req.body;

        if (!sessionId||!metrics)
        {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields'
            });
        }

        const session=sessionManager.updateMetrics(sessionId, metrics);

        res.json({
            success: true,
            metrics: session.metrics
        });
    } catch (error)
    {
        console.error('Update metrics error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update metrics',
            message: error.message
        });
    }
});

/**
 * Check submission cooldown
 * POST /session/check-cooldown
 */
router.post('/check-cooldown', async (req, res) =>
{
    try
    {
        const {sessionId, cooldownMs}=req.body;

        if (!sessionId)
        {
            return res.status(400).json({
                success: false,
                error: 'sessionId is required'
            });
        }

        const result=sessionManager.checkSubmissionCooldown(sessionId, cooldownMs||3000);

        if (!result.allowed)
        {
            return res.status(429).json({
                success: false,
                allowed: false,
                remainingTime: result.remainingTime,
                message: result.message
            });
        }

        res.json({
            success: true,
            allowed: true
        });
    } catch (error)
    {
        console.error('Check cooldown error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to check cooldown',
            message: error.message
        });
    }
});

/**
 * Complete session
 * POST /session/complete
 */
router.post('/complete', async (req, res) =>
{
    try
    {
        const {sessionId}=req.body;

        if (!sessionId)
        {
            return res.status(400).json({
                success: false,
                error: 'sessionId is required'
            });
        }

        const session=sessionManager.completeSession(sessionId);
        const summary=sessionManager.getSessionSummary(sessionId);

        res.json({
            success: true,
            summary
        });
    } catch (error)
    {
        console.error('Complete session error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to complete session',
            message: error.message
        });
    }
});

/**
 * Terminate session
 * POST /session/terminate
 */
router.post('/terminate', async (req, res) =>
{
    try
    {
        const {sessionId, reason}=req.body;

        if (!sessionId)
        {
            return res.status(400).json({
                success: false,
                error: 'sessionId is required'
            });
        }

        const session=sessionManager.terminateSession(sessionId, reason||'manual');
        const summary=sessionManager.getSessionSummary(sessionId);

        res.json({
            success: true,
            summary
        });
    } catch (error)
    {
        console.error('Terminate session error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to terminate session',
            message: error.message
        });
    }
});

/**
 * Get session summary
 * GET /session/:sessionId/summary
 */
router.get('/:sessionId/summary', async (req, res) =>
{
    try
    {
        const {sessionId}=req.params;
        const summary=sessionManager.getSessionSummary(sessionId);

        res.json({
            success: true,
            summary
        });
    } catch (error)
    {
        console.error('Get summary error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get summary',
            message: error.message
        });
    }
});

module.exports=router;
