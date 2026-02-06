const express=require('express');
const router=express.Router();
const axios=require('axios');

// Generate AI coding question using Groq
router.post('/generate', async (req, res) =>
{
    try
    {
        const {difficulty, topics, language}=req.body;

        if (!process.env.GROQ_API_KEY)
        {
            return res.status(500).json({
                success: false,
                error: 'Groq API key not configured'
            });
        }

        const prompt=buildQuestionPrompt(difficulty, topics, language);

        const response=await axios.post(
            'https://api.groq.com/openai/v1/chat/completions',
            {
                messages: [
                    {
                        role: 'system',
                        content: `You are an expert coding question generator. You MUST follow these rules strictly:
1. Return ONLY valid JSON - no markdown, no code blocks, no extra text.
2. Every test case expected output MUST be the correct result of running the reference solution on the input. Double-check each one.
3. The reference solution you provide MUST be correct and produce the exact expected outputs.
4. Keep problem descriptions clear and concise. Do NOT include rambling or contradictory explanations.
5. Examples should show a simple walkthrough - input, what happens step by step, output.
6. Test case inputs must be structured as JSON objects with named parameters matching the function signature.
7. Test case outputs must be the actual computed value (number, array, string, boolean) - NOT a stringified version.`
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                model: 'llama-3.3-70b-versatile',
                temperature: 0.3,
                seed: Math.floor(Math.random()*10000),
                stream: false
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
                }
            }
        );

        const questionText=response.data.choices[0].message.content;
        const question=parseQuestionResponse(questionText);

        // Add metadata
        question.id='ai_'+Date.now();
        question.difficulty=difficulty||'Medium';
        question.topics=topics||['AI Generated'];
        question.domain='AI Generated';
        question.companies=[];
        question.isAIGenerated=true;

        // Validate test cases by running the reference solution
        if (question.referenceSolution && question.testCases && question.testCases.length > 0)
        {
            try
            {
                const validatedQuestion = await validateAndFixTestCases(question, language || 'python');
                res.json({
                    success: true,
                    question: validatedQuestion
                });
            } catch (valError)
            {
                console.warn('Test case validation failed, returning unvalidated question:', valError.message);
                // Remove reference solution before sending to frontend
                delete question.referenceSolution;
                res.json({
                    success: true,
                    question: question
                });
            }
        } else
        {
            delete question.referenceSolution;
            res.json({
                success: true,
                question: question
            });
        }

    } catch (error)
    {
        console.error('AI Question Generation Error:', error.response?.data||error.message);
        res.status(500).json({
            success: false,
            error: error.response?.data?.error?.message||error.message
        });
    }
});

function buildQuestionPrompt(difficulty, topics, language)
{
    const difficultyLevel=difficulty||'Medium';
    const topicList=topics&&topics.length>0? topics.join(', '):'algorithms and data structures';
    const lang=language||'python';

    return `Generate a unique ${difficultyLevel} coding problem focused on ${topicList}.

CRITICAL RULES:
- The problem must have ONE clear, unambiguous algorithm. Do NOT invent convoluted multi-step logic.
- Every test case output MUST be exactly what the reference solution produces when given that input. Verify each one.
- Provide a correct reference solution that produces the exact expected outputs.
- Keep explanations simple and mathematically verifiable.
- Test case inputs must be JSON objects with keys matching the function parameters.
- Test case outputs must be actual values (arrays, numbers, booleans, strings) — NOT stringified.

Requirements:
- Clear problem statement with a single well-defined algorithm
- 2-3 examples with short, correct explanations
- Constraints
- At least 5 test cases (3 visible, 2 hidden) — all with CORRECT expected outputs
- Starter code for python, javascript, java, cpp
- A correct reference solution in ${lang}
- 2-3 hints

Return ONLY valid JSON (no markdown, no code blocks):
{
  "title": "Problem Title",
  "description": "Clear problem description with a single well-defined task",
  "examples": [
    {
      "input": "description of input",
      "output": "expected output",
      "explanation": "short step-by-step explanation"
    }
  ],
  "constraints": ["constraint 1", "constraint 2"],
  "hints": ["hint 1", "hint 2"],
  "referenceSolution": "def function_name(params):\\n    # complete correct solution\\n    return result",
  "testCases": [
    {
      "input": {"param1": [1,2,3], "param2": 5},
      "output": 10,
      "hidden": false
    },
    {
      "input": {"param1": [4,5,6], "param2": 3},
      "output": 7,
      "hidden": true
    }
  ],
  "starterCode": {
    "python": "def function_name(param):\\n    pass",
    "javascript": "function functionName(param) {\\n    \\n}",
    "java": "public class Solution {\\n    public ReturnType functionName(Type param) {\\n        \\n    }\\n}",
    "cpp": "class Solution {\\npublic:\\n    ReturnType functionName(Type param) {\\n        \\n    }\\n};"
  },
  "functionName": {
    "python": "function_name",
    "javascript": "functionName",
    "java": "functionName",
    "cpp": "functionName"
  }
}`;
}

function parseQuestionResponse(responseText)
{
    try
    {
        // Remove markdown code blocks if present
        let cleaned=responseText.trim();
        if (cleaned.startsWith('```json'))
        {
            cleaned=cleaned.substring(7);
        } else if (cleaned.startsWith('```'))
        {
            cleaned=cleaned.substring(3);
        }
        if (cleaned.endsWith('```'))
        {
            cleaned=cleaned.substring(0, cleaned.length-3);
        }
        cleaned=cleaned.trim();

        const question=JSON.parse(cleaned);

        // Validate required fields
        if (!question.title||!question.description)
        {
            throw new Error('Missing required fields');
        }

        // Ensure arrays exist
        question.examples=question.examples||[];
        question.constraints=question.constraints||[];
        question.hints=question.hints||[];
        question.testCases=question.testCases||[];
        question.starterCode=question.starterCode||{};
        question.functionName=question.functionName||{};

        return question;
    } catch (error)
    {
        console.error('Failed to parse AI question:', error);
        // Return a fallback question
        return {
            title: 'AI Generated Problem',
            description: 'The AI generated response could not be parsed. Please try again.',
            examples: [],
            constraints: [],
            hints: [],
            testCases: [],
            starterCode: {},
            functionName: {}
        };
    }
}

/**
 * Validate AI-generated test cases by running the reference solution
 * and updating expected outputs to match actual results
 */
async function validateAndFixTestCases(question, language)
{
    const testRunner = require('../services/testRunner');
    const refSolution = question.referenceSolution;
    const funcName = question.functionName;

    if (!refSolution || !funcName) return question;

    // Determine language of reference solution
    const lang = detectLanguage(refSolution) || language || 'python';

    let fixedCount = 0;

    for (let i = 0; i < question.testCases.length; i++)
    {
        const tc = question.testCases[i];

        try
        {
            // Normalize input for the test runner
            let normalizedInput = tc.input;
            if (typeof normalizedInput === 'string')
            {
                normalizedInput = { __raw: normalizedInput };
            } else if (Array.isArray(normalizedInput))
            {
                const obj = {};
                normalizedInput.forEach((val, idx) => { obj['param' + idx] = val; });
                normalizedInput = obj;
            }

            const testCase = { input: normalizedInput, output: tc.output, hidden: tc.hidden };
            const testCode = testRunner.generateTestCode(refSolution, lang, testCase, funcName);
            const result = await testRunner.executeCode(testCode, lang);

            if (result.output && !result.error)
            {
                // Parse the actual output from reference solution
                let actualOutput;
                try
                {
                    actualOutput = JSON.parse(result.output.trim());
                } catch (e)
                {
                    actualOutput = result.output.trim();
                }

                // Compare with expected - if different, fix it
                const expectedStr = JSON.stringify(tc.output);
                const actualStr = JSON.stringify(actualOutput);

                if (expectedStr !== actualStr)
                {
                    console.log(`[AI Validation] Test case ${i + 1}: Expected ${expectedStr} but ref solution produced ${actualStr}. Fixing.`);
                    question.testCases[i].output = actualOutput;
                    fixedCount++;
                }
            }
        } catch (err)
        {
            console.warn(`[AI Validation] Failed to validate test case ${i + 1}:`, err.message);
        }
    }

    if (fixedCount > 0)
    {
        console.log(`[AI Validation] Fixed ${fixedCount}/${question.testCases.length} test cases for "${question.title}"`);
    }

    // Remove reference solution before sending to frontend (don't leak the answer)
    delete question.referenceSolution;

    return question;
}

function detectLanguage(code)
{
    if (code.includes('def ') && code.includes(':')) return 'python';
    if (code.includes('function ') || code.includes('=>') || code.includes('const ')) return 'javascript';
    if (code.includes('public class') || code.includes('public static')) return 'java';
    if (code.includes('#include') || code.includes('std::')) return 'cpp';
    return null;
}

// Run tests for AI-generated questions (test cases passed from frontend)
router.post('/run-tests', async (req, res) => {
    try {
        const { code, language, testCases, functionName } = req.body;

        if (!code || !language || !testCases || testCases.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: code, language, and testCases'
            });
        }

        // Normalize AI test cases to match testRunner expected format
        const normalizedTestCases = testCases.map(tc => {
            let normalizedInput = tc.input;

            // If input is a string like "[1, 2, 3], 2", keep as raw args string
            // If input is an array, convert to object with param indices
            // If input is already an object, use as-is
            if (typeof normalizedInput === 'string') {
                // Will be handled by formatArgs as raw string
                normalizedInput = { __raw: normalizedInput };
            } else if (Array.isArray(normalizedInput)) {
                const obj = {};
                normalizedInput.forEach((val, i) => { obj['param' + i] = val; });
                normalizedInput = obj;
            }

            // Normalize output - AI may return outputs as strings that should be arrays/numbers
            let normalizedOutput = tc.output !== undefined ? tc.output : tc.expectedOutput;
            if (typeof normalizedOutput === 'string') {
                try {
                    const parsed = JSON.parse(normalizedOutput);
                    normalizedOutput = parsed;
                } catch (e) {
                    // Keep as string if not valid JSON
                }
            }

            return {
                input: normalizedInput,
                output: normalizedOutput,
                hidden: tc.hidden || false
            };
        });

        const testRunner = require('../services/testRunner');
        const testResults = await testRunner.runTests(code, language, normalizedTestCases, functionName);

        const allPassed = testResults.allPassed;

        res.json({
            success: true,
            message: allPassed ? '🎉 Accepted! All test cases passed.' : '❌ Wrong Answer. Some test cases failed.',
            solved: allPassed,
            results: {
                allPassed: testResults.allPassed,
                totalTests: testResults.totalTests,
                passedTests: testResults.passedTests,
                failedTests: testResults.failedTests,
                hiddenPassed: testResults.hiddenPassed,
                hiddenTotal: testResults.hiddenTotal,
                visibleTests: testResults.testResults.filter(t => !t.hidden)
            }
        });
    } catch (error) {
        console.error('AI Question Run Tests Error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports=router;
