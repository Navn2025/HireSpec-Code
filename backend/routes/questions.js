const express=require('express');
const router=express.Router();
const questionBank=require('../services/questionBank');
const testRunner=require('../services/testRunner');

/**
 * Get all filter options
 * GET /questions/filters
 */
router.get('/filters', async (req, res) =>
{
    try
    {
        const filters=questionBank.getFilterOptions();

        res.json({
            success: true,
            filters
        });
    } catch (error)
    {
        console.error('Get filters error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get filters',
            message: error.message
        });
    }
});

/**
 * Get random question with filters
 * GET /questions/random?difficulty=easy&company=google&topics=arrays,strings&domain=algorithms
 */
router.get('/random', async (req, res) =>
{
    try
    {
        const {difficulty, company, topics, domain}=req.query;

        const filters={};
        if (difficulty) filters.difficulty=difficulty;
        if (company) filters.company=company;
        if (domain) filters.domain=domain;
        if (topics) filters.topics=topics.split(',');

        const question=questionBank.getRandomQuestion(filters);

        if (!question)
        {
            return res.status(404).json({
                success: false,
                error: 'No questions found',
                message: 'No questions match the selected filters'
            });
        }

        // Strip test cases before sending to frontend
        const sanitized=questionBank.sanitizeQuestion(question);

        res.json({
            success: true,
            question: sanitized
        });
    } catch (error)
    {
        console.error('Get random question error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get question',
            message: error.message
        });
    }
});

/**
 * Get all questions with optional filters
 * GET /questions?difficulty=medium&company=amazon
 */
router.get('/', async (req, res) =>
{
    try
    {
        const {difficulty, company, topics, domain}=req.query;

        const filters={};
        if (difficulty) filters.difficulty=difficulty;
        if (company) filters.company=company;
        if (domain) filters.domain=domain;
        if (topics) filters.topics=topics.split(',');

        const questions=questionBank.getAllQuestions(filters);

        res.json({
            success: true,
            count: questions.length,
            questions: questions.map(q => ({
                id: q.id,
                title: q.title,
                difficulty: q.difficulty,
                domain: q.domain,
                topics: q.topics,
                companies: q.companies
            }))
        });
    } catch (error)
    {
        console.error('Get questions error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get questions',
            message: error.message
        });
    }
});

/**
 * Get question by ID
 * GET /questions/:id
 */
router.get('/:id', async (req, res) =>
{
    try
    {
        const {id}=req.params;
        const question=questionBank.getQuestionById(id);

        if (!question)
        {
            return res.status(404).json({
                success: false,
                error: 'Question not found'
            });
        }

        // Strip test cases before sending to frontend
        const sanitized=questionBank.sanitizeQuestion(question);

        res.json({
            success: true,
            question: sanitized
        });
    } catch (error)
    {
        console.error('Get question by ID error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get question',
            message: error.message
        });
    }
});

/**
 * Run code against test cases
 * POST /questions/run-tests
 */
router.post('/run-tests', async (req, res) =>
{
    try
    {
        const {questionId, language, code}=req.body;

        if (!questionId||!language||!code)
        {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields',
                message: 'questionId, language, and code are required'
            });
        }

        const question=questionBank.getQuestionById(questionId);

        if (!question)
        {
            return res.status(404).json({
                success: false,
                error: 'Question not found'
            });
        }

        if (!question.testCases||question.testCases.length===0)
        {
            return res.status(400).json({
                success: false,
                error: 'No test cases available for this question'
            });
        }

        // Run tests
        const testResults=await testRunner.runTests(
            code,
            language,
            question.testCases,
            question.functionName
        );

        res.json({
            success: true,
            results: {
                allPassed: testResults.allPassed,
                totalTests: testResults.totalTests,
                passedTests: testResults.passedTests,
                failedTests: testResults.failedTests,
                hiddenPassed: testResults.hiddenPassed,
                hiddenTotal: testResults.hiddenTotal,
                visibleTests: testResults.testResults.filter(t => !t.hidden),
                error: testResults.error
            }
        });
    } catch (error)
    {
        console.error('Run tests error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to run tests',
            message: error.message
        });
    }
});

/**
 * Submit solution for a question
 * POST /questions/submit
 */
router.post('/submit', async (req, res) =>
{
    try
    {
        const {userId, questionId, language, code}=req.body;

        if (!userId||!questionId||!language||!code)
        {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields',
                message: 'userId, questionId, language, and code are required'
            });
        }

        const question=questionBank.getQuestionById(questionId);

        if (!question)
        {
            return res.status(404).json({
                success: false,
                error: 'Question not found'
            });
        }

        // Run tests to validate solution
        const testResults=await testRunner.runTests(
            code,
            language,
            question.testCases,
            question.functionName
        );

        // Mark as solved only if all tests pass
        const solved=testResults.allPassed;

        const userProgress=questionBank.markQuestionSolved(
            userId,
            questionId,
            language,
            code,
            {
                allPassed: testResults.allPassed,
                passedTests: testResults.passedTests,
                totalTests: testResults.totalTests
            }
        );

        res.json({
            success: true,
            message: solved? '🎉 Accepted! All test cases passed.':'❌ Wrong Answer. Some test cases failed.',
            solved,
            results: {
                allPassed: testResults.allPassed,
                totalTests: testResults.totalTests,
                passedTests: testResults.passedTests,
                failedTests: testResults.failedTests,
                hiddenPassed: testResults.hiddenPassed,
                hiddenTotal: testResults.hiddenTotal,
                visibleTests: testResults.testResults.filter(t => !t.hidden)
            },
            progress: userProgress
        });
    } catch (error)
    {
        console.error('Submit solution error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to submit solution',
            message: error.message
        });
    }
});

/**
 * Get user progress
 * GET /questions/progress/:userId
 */
router.get('/progress/:userId', async (req, res) =>
{
    try
    {
        const {userId}=req.params;
        const progress=questionBank.getUserProgress(userId);

        res.json({
            success: true,
            progress
        });
    } catch (error)
    {
        console.error('Get user progress error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get progress',
            message: error.message
        });
    }
});

/**
 * Get question bank statistics
 * GET /questions/stats
 */
router.get('/stats/overview', async (req, res) =>
{
    try
    {
        const stats=questionBank.getStatistics();

        res.json({
            success: true,
            stats
        });
    } catch (error)
    {
        console.error('Get statistics error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get statistics',
            message: error.message
        });
    }
});

module.exports=router;
