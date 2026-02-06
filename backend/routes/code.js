const express=require('express');
const router=express.Router();
const codeExecutor=require('../services/codeExecutor');
const sessionManager=require('../services/sessionManager');

// Execute code with session tracking
router.post('/execute', async (req, res) =>
{
    try
    {
        const {code, language, input, sessionId}=req.body;

        // Validation
        if (!code||!language)
        {
            return res.status(400).json({
                error: 'Missing required fields',
                message: 'Code and language are required'
            });
        }

        // Check session and cooldown if sessionId provided
        if (sessionId)
        {
            try
            {
                const cooldownCheck=sessionManager.checkSubmissionCooldown(sessionId, 3000);
                if (!cooldownCheck.allowed)
                {
                    return res.status(429).json({
                        success: false,
                        error: 'Cooldown active',
                        message: cooldownCheck.message,
                        remainingTime: cooldownCheck.remainingTime
                    });
                }
            } catch (err)
            {
                console.warn('Session check failed:', err.message);
            }
        }

        // Execute code
        const result=await codeExecutor.execute(code, language, input||'');

        // Record submission if session exists
        if (sessionId)
        {
            try
            {
                sessionManager.recordSubmission(sessionId, {
                    code,
                    language,
                    result,
                    executionTime: result.executionTime
                });
            } catch (err)
            {
                console.warn('Failed to record submission:', err.message);
            }
        }

        res.json({
            success: true,
            output: result.output,
            errors: result.errors,
            executionTime: result.executionTime,
            hasError: result.hasError
        });

    } catch (error)
    {
        console.error('Execution error:', error);
        res.status(500).json({
            success: false,
            error: 'Execution failed',
            message: error.message
        });
    }
});

// Validate syntax
router.post('/validate', async (req, res) =>
{
    try
    {
        const {code, language}=req.body;

        if (!code||!language)
        {
            return res.status(400).json({
                error: 'Missing required fields'
            });
        }

        const validation=await codeExecutor.validateSyntax(code, language);

        res.json({
            valid: validation.valid,
            errors: validation.errors
        });

    } catch (error)
    {
        res.status(500).json({
            error: 'Validation failed',
            message: error.message
        });
    }
});

module.exports=router;
