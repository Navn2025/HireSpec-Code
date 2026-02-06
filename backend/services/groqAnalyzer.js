const axios=require('axios');

class GroqAnalyzer
{
    constructor()
    {
        this.apiKey=process.env.GROQ_API_KEY;
        this.apiUrl='https://api.groq.com/openai/v1/chat/completions';
        // Updated to current supported model (llama-3.3-70b-versatile or mixtral-8x7b-32768)
        this.model='llama-3.3-70b-versatile';
    }

    async analyzeCode({code, language, executionResult})
    {
        try
        {
            const prompt=this.buildAnalysisPrompt(code, language, executionResult);

            const response=await axios.post(
                this.apiUrl,
                {
                    messages: [
                        {
                            role: 'system',
                            content: 'You are an expert code reviewer and teacher. Analyze code thoroughly, identify mistakes, provide suggestions, and rate code quality. Return responses in valid JSON format only.'
                        },
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    model: this.model,
                    temperature: 0,
                    seed: 42,
                    stream: false
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.apiKey}`
                    }
                }
            );

            const analysisText=response.data.choices[0].message.content;

            // Parse the JSON response from Groq
            const analysis=this.parseGroqResponse(analysisText);

            return analysis;

        } catch (error)
        {
            console.error('Groq API Error:', error.response?.data||error.message);

            // Return fallback analysis if API fails
            return this.getFallbackAnalysis(code, language, executionResult);
        }
    }

    buildAnalysisPrompt(code, language, executionResult)
    {
        return `Analyze the following ${language} code comprehensively and provide detailed feedback.

CODE:
\`\`\`${language}
${code}
\`\`\`

${executionResult? `
EXECUTION RESULT:
- Output: ${executionResult.output||'None'}
- Errors: ${executionResult.errors||'None'}
- Execution Time: ${executionResult.executionTime}ms
- Has Error: ${executionResult.hasError}
` :''}

Please analyze and provide a JSON response with the following structure (return ONLY valid JSON, no markdown):
{
  "mistakes": [
    {
      "type": "syntax|runtime|logic|quality",
      "line": number or null,
      "severity": "critical|warning|info",
      "message": "Clear description of the issue",
      "explanation": "Detailed explanation of why this is a problem",
      "fix": "Suggested fix or corrected code snippet"
    }
  ],
  "suggestions": [
    {
      "category": "performance|readability|best-practices|security",
      "title": "Brief suggestion title",
      "description": "Detailed suggestion",
      "codeExample": "Example of suggested improvement"
    }
  ],
  "qualityScore": number (0-100),
  "complexity": {
    "timeComplexity": "O(n) notation",
    "spaceComplexity": "O(n) notation",
    "explanation": "Brief explanation"
  },
  "bestPractices": [
    {
      "title": "Best practice title",
      "description": "What to do",
      "applied": true or false
    }
  ],
  "improvements": [
    "List of specific improvements that can be made"
  ]
}`;
    }

    parseGroqResponse(responseText)
    {
        try
        {
            // Remove markdown code blocks if present
            let cleanText=responseText.trim();
            cleanText=cleanText.replace(/```json\n?/g, '').replace(/```\n?/g, '');

            const parsed=JSON.parse(cleanText);

            // Validate and sanitize the response
            return {
                mistakes: Array.isArray(parsed.mistakes)? parsed.mistakes:[],
                suggestions: Array.isArray(parsed.suggestions)? parsed.suggestions:[],
                qualityScore: typeof parsed.qualityScore==='number'? parsed.qualityScore:70,
                complexity: parsed.complexity||{
                    timeComplexity: 'Unknown',
                    spaceComplexity: 'Unknown',
                    explanation: 'Complexity analysis not available'
                },
                bestPractices: Array.isArray(parsed.bestPractices)? parsed.bestPractices:[],
                improvements: Array.isArray(parsed.improvements)? parsed.improvements:[]
            };
        } catch (error)
        {
            console.error('Failed to parse Groq response:', error);

            // Try to extract useful information even if JSON parsing fails
            return this.extractFallbackFromText(responseText);
        }
    }

    extractFallbackFromText(text)
    {
        return {
            mistakes: [],
            suggestions: [
                {
                    category: 'general',
                    title: 'AI Analysis',
                    description: text.substring(0, 500),
                    codeExample: null
                }
            ],
            qualityScore: 70,
            complexity: {
                timeComplexity: 'Unknown',
                spaceComplexity: 'Unknown',
                explanation: 'Analysis in progress'
            },
            bestPractices: [],
            improvements: ['Review the AI feedback for detailed insights']
        };
    }

    getFallbackAnalysis(code, language, executionResult)
    {
        const mistakes=[];
        const suggestions=[];

        // Basic syntax analysis
        if (executionResult&&executionResult.hasError)
        {
            mistakes.push({
                type: executionResult.errors.includes('Syntax')? 'syntax':'runtime',
                line: null,
                severity: 'critical',
                message: 'Code execution failed',
                explanation: executionResult.errors,
                fix: 'Review the error message and fix the indicated issues'
            });
        }

        // Code length check
        const lines=code.split('\n').length;
        if (lines>100)
        {
            suggestions.push({
                category: 'readability',
                title: 'Code Length',
                description: 'Consider breaking down long functions into smaller, reusable components',
                codeExample: null
            });
        }

        // Variable naming check (basic)
        if (/\b[a-z]\b/.test(code)&&language!=='c')
        {
            suggestions.push({
                category: 'best-practices',
                title: 'Variable Naming',
                description: 'Use descriptive variable names instead of single letters',
                codeExample: 'Use "count" instead of "c", "index" instead of "i" (except in loops)'
            });
        }

        return {
            mistakes,
            suggestions,
            qualityScore: executionResult&&!executionResult.hasError? 75:50,
            complexity: {
                timeComplexity: 'Analysis not available',
                spaceComplexity: 'Analysis not available',
                explanation: 'Connect to Groq API for detailed complexity analysis'
            },
            bestPractices: [
                {
                    title: 'Code Documentation',
                    description: 'Add comments to explain complex logic',
                    applied: code.includes('//')||code.includes('#')
                }
            ],
            improvements: [
                'Connect Groq API key for detailed AI-powered analysis',
                'Review code for syntax and logic errors',
                'Consider adding error handling'
            ]
        };
    }

    async getSuggestions(code, language)
    {
        try
        {
            const prompt=`Provide 5 specific improvement suggestions for this ${language} code:

\`\`\`${language}
${code}
\`\`\`

Return as JSON array with objects containing: category, title, description, codeExample`;

            const response=await axios.post(
                this.apiUrl,
                {
                    messages: [
                        {
                            role: 'system',
                            content: 'You are a helpful coding assistant. Provide practical suggestions.'
                        },
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    model: this.model,
                    temperature: 0.7
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.apiKey}`
                    }
                }
            );

            const suggestionsText=response.data.choices[0].message.content;
            const suggestions=JSON.parse(suggestionsText.replace(/```json\n?/g, '').replace(/```\n?/g, ''));

            return Array.isArray(suggestions)? suggestions:[];

        } catch (error)
        {
            console.error('Suggestions error:', error.message);
            return [{
                category: 'general',
                title: 'Connect Groq API',
                description: 'Add your Groq API key to get AI-powered suggestions',
                codeExample: null
            }];
        }
    }
}

module.exports=new GroqAnalyzer();
