const axios=require('axios');

/**
 * AI-Generated Code Detection Service
 * Analyzes code submissions for signs of AI generation using
 * both heuristic analysis and Groq AI verification
 */
class AIDetector
{
    constructor()
    {
        this.apiKey=process.env.GROQ_API_KEY;
        this.apiUrl='https://api.groq.com/openai/v1/chat/completions';
        this.model='llama-3.3-70b-versatile';
    }

    /**
     * Full AI detection pipeline
     * Combines heuristic signals + Groq AI analysis + behavioral metrics
     */
    async detectAIGenerated(code, language, behaviorMetrics={})
    {
        const heuristicResult=this.heuristicAnalysis(code, language);
        const behaviorResult=this.analyzeBehavior(behaviorMetrics);

        let aiAnalysisResult=null;
        try
        {
            aiAnalysisResult=await this.groqDetection(code, language);
        } catch (err)
        {
            console.warn('Groq AI detection failed, using heuristics only:', err.message);
        }

        // Combine all signals into a final score (0-100, higher = more likely AI)
        const weights={
            heuristic: 0.30,
            behavior: 0.35,
            aiAnalysis: 0.35
        };

        let finalScore;
        if (aiAnalysisResult)
        {
            finalScore=Math.round(
                heuristicResult.score*weights.heuristic+
                behaviorResult.score*weights.behavior+
                aiAnalysisResult.score*weights.aiAnalysis
            );
        } else
        {
            // Without AI analysis, reweight
            finalScore=Math.round(
                heuristicResult.score*0.45+
                behaviorResult.score*0.55
            );
        }

        const verdict=this.getVerdict(finalScore);

        return {
            finalScore,
            verdict: verdict.label,
            confidence: verdict.confidence,
            color: verdict.color,
            details: {
                heuristic: {
                    score: heuristicResult.score,
                    signals: heuristicResult.signals
                },
                behavior: {
                    score: behaviorResult.score,
                    signals: behaviorResult.signals
                },
                aiAnalysis: aiAnalysisResult? {
                    score: aiAnalysisResult.score,
                    reasoning: aiAnalysisResult.reasoning
                }:null
            },
            suggestions: this.getSuggestions(finalScore, heuristicResult, behaviorResult, aiAnalysisResult)
        };
    }

    /**
     * Heuristic analysis — pattern matching for AI code fingerprints
     */
    heuristicAnalysis(code, language)
    {
        const signals=[];
        let score=0;
        const lines=code.split('\n');
        const nonEmptyLines=lines.filter(l => l.trim().length>0);

        // 1. Comment density & style
        const commentPatterns=language==='python'
            ? [/^\s*#/, /^\s*"""/, /^\s*'''/]
            :[/^\s*\/\//, /^\s*\/\*/, /^\s*\*/];
        const commentLines=lines.filter(l => commentPatterns.some(p => p.test(l))).length;
        const commentRatio=commentLines/Math.max(nonEmptyLines.length, 1);

        if (commentRatio>0.35)
        {
            score+=15;
            signals.push({signal: 'High comment density', detail: `${Math.round(commentRatio*100)}% of lines are comments`, weight: 15});
        }

        // 2. Docstrings on every function (Python)
        if (language==='python')
        {
            const funcCount=(code.match(/def\s+\w+/g)||[]).length;
            const docstringCount=(code.match(/def\s+\w+[^:]+:\s*\n\s+(?:"""|\'\'\').*?(?:"""|\'\'\')*/gs)||[]).length;
            if (funcCount>0&&docstringCount>=funcCount)
            {
                score+=12;
                signals.push({signal: 'Every function has docstring', detail: `${docstringCount}/${funcCount} functions documented`, weight: 12});
            }
        }

        // 3. Overly descriptive variable names
        const varPatterns=language==='python'
            ? code.match(/\b[a-z]+(?:_[a-z]+){3,}\b/g)
            :code.match(/\b[a-z]+(?:[A-Z][a-z]+){3,}\b/g);
        if (varPatterns&&varPatterns.length>=3)
        {
            score+=10;
            signals.push({signal: 'Overly descriptive naming', detail: `Found ${varPatterns.length} very long variable names`, weight: 10});
        }

        // 4. Perfect error handling patterns
        const tryCatchCount=language==='python'
            ? (code.match(/\btry\s*:/g)||[]).length
            :(code.match(/\btry\s*\{/g)||[]).length;
        if (tryCatchCount>=2&&nonEmptyLines.length<40)
        {
            score+=10;
            signals.push({signal: 'Excessive error handling', detail: `${tryCatchCount} try blocks in ${nonEmptyLines.length} lines`, weight: 10});
        }

        // 5. Type hints everywhere (Python)
        if (language==='python')
        {
            const typeHintFuncs=(code.match(/def\s+\w+\([^)]*:\s*\w+/g)||[]).length;
            const returnHints=(code.match(/->\s*\w+/g)||[]).length;
            if (typeHintFuncs>=2&&returnHints>=2)
            {
                score+=8;
                signals.push({signal: 'Comprehensive type hints', detail: `${typeHintFuncs} param hints, ${returnHints} return hints`, weight: 8});
            }
        }

        // 6. Consistent formatting perfection
        const indentSizes=nonEmptyLines
            .map(l => l.match(/^(\s*)/)[1].length)
            .filter(s => s>0);
        if (indentSizes.length>5)
        {
            const indentUnit=language==='python'? 4:2;
            const perfectIndents=indentSizes.filter(s => s%indentUnit===0).length;
            const indentPerfection=perfectIndents/indentSizes.length;
            if (indentPerfection===1.0&&indentSizes.length>10)
            {
                score+=5;
                signals.push({signal: 'Perfect indentation', detail: '100% consistent indentation throughout', weight: 5});
            }
        }

        // 7. AI boilerplate phrases in comments
        const aiPhrases=[
            /# (?:initialize|define|create|set up|handle|process|validate|check|ensure|iterate|calculate)/i,
            /\/\/ (?:initialize|define|create|set up|handle|process|validate|check|ensure|iterate|calculate)/i,
            /# (?:this|we|the) (?:function|method|class|code|solution)/i,
            /# (?:base case|edge case|corner case|time complexity|space complexity)/i,
            /# O\(\w+\)/i
        ];
        const aiPhraseMatches=lines.filter(l => aiPhrases.some(p => p.test(l))).length;
        if (aiPhraseMatches>=3)
        {
            score+=15;
            signals.push({signal: 'AI-style comments detected', detail: `${aiPhraseMatches} lines with typical AI comment patterns`, weight: 15});
        }

        // 8. Solution structure patterns (algorithm + helpers + main)
        if (language==='python')
        {
            const hasMainGuard=/if\s+__name__\s*==\s*['"]__main__['"]/.test(code);
            const hasHelper=(code.match(/def\s+_?\w+/g)||[]).length>=3;
            if (hasMainGuard&&hasHelper&&nonEmptyLines.length<50)
            {
                score+=8;
                signals.push({signal: 'Template structure', detail: 'Multiple helpers + main guard in short code', weight: 8});
            }
        }

        // 9. Code length vs complexity balance
        if (nonEmptyLines.length>20&&nonEmptyLines.length<60)
        {
            const uniqueWords=new Set(code.match(/\b[a-zA-Z_]\w+\b/g)||[]);
            if (uniqueWords.size>30)
            {
                score+=5;
                signals.push({signal: 'High vocabulary diversity', detail: `${uniqueWords.size} unique identifiers`, weight: 5});
            }
        }

        // Cap at 100
        score=Math.min(score, 100);

        return {score, signals};
    }

    /**
     * Behavioral analysis — how the code was written
     */
    analyzeBehavior(metrics)
    {
        const signals=[];
        let score=0;

        if (!metrics||Object.keys(metrics).length===0)
        {
            return {score: 0, signals: [{signal: 'No behavior data', detail: 'Anti-cheat not enabled', weight: 0}]};
        }

        // 1. Paste attempts
        const pasteAttempts=metrics.pasteAttempts||0;
        if (pasteAttempts>=1)
        {
            const pasteScore=Math.min(pasteAttempts*15, 40);
            score+=pasteScore;
            signals.push({signal: 'Paste detected', detail: `${pasteAttempts} paste attempt(s)`, weight: pasteScore});
        }

        // 2. Tab switches (likely copying from AI tool)
        const tabSwitches=metrics.tabSwitches||0;
        if (tabSwitches>=2)
        {
            const tabScore=Math.min(tabSwitches*8, 30);
            score+=tabScore;
            signals.push({signal: 'Tab switches', detail: `${tabSwitches} switches (possible AI tool usage)`, weight: tabScore});
        }

        // 3. Typing speed / keystroke analysis
        const totalKeystrokes=metrics.totalKeystrokes||0;
        const codeLength=metrics.codeLength||0;
        if (codeLength>100&&totalKeystrokes<codeLength*0.3)
        {
            score+=25;
            signals.push({signal: 'Low keystroke ratio', detail: `${totalKeystrokes} keystrokes for ${codeLength} chars — likely pasted`, weight: 25});
        }

        // 4. Time to solution
        const solveDuration=metrics.solveDuration||0; // in seconds
        if (solveDuration>0&&solveDuration<60&&codeLength>200)
        {
            score+=20;
            signals.push({signal: 'Suspiciously fast', detail: `${solveDuration}s for ${codeLength} chars`, weight: 20});
        }

        // 5. Focus losses
        const focusLosses=metrics.focusLosses||0;
        if (focusLosses>=3)
        {
            const focusScore=Math.min(focusLosses*5, 15);
            score+=focusScore;
            signals.push({signal: 'Frequent focus loss', detail: `${focusLosses} focus losses`, weight: focusScore});
        }

        score=Math.min(score, 100);
        return {score, signals};
    }

    /**
     * Groq AI-powered detection — ask the LLM to evaluate
     */
    async groqDetection(code, language)
    {
        if (!this.apiKey) return null;

        const prompt=`Analyze the following ${language} code and determine if it was likely written by a human or generated by an AI (like ChatGPT, Copilot, Claude, etc.).

CODE:
\`\`\`${language}
${code}
\`\`\`

Look for these AI signals:
1. Overly structured/organized code with perfect formatting
2. Comprehensive comments explaining every step
3. Boilerplate patterns typical of AI (docstrings on everything, type hints everywhere)
4. Generic variable names that are overly descriptive
5. Perfect error handling that seems unnecessary for a practice problem
6. Code that looks like it came from a textbook/tutorial
7. Unusually clean code for a timed coding challenge

Also look for human signals:
1. Inconsistent style or formatting
2. Abbreviated variable names
3. Missing comments or sparse documentation
4. Iterative approach (code that evolved/was edited)
5. Personal coding quirks or unusual patterns
6. Minor imperfections

Return ONLY valid JSON (no markdown):
{
  "score": <number 0-100, where 0=definitely human, 100=definitely AI>,
  "reasoning": "<2-3 sentence explanation>",
  "signals": ["signal1", "signal2"]
}`;

        const response=await axios.post(
            this.apiUrl,
            {
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert at detecting AI-generated code. Be accurate and fair — some humans write clean code too. Focus on the combination of signals rather than any single indicator. Return only valid JSON.'
                    },
                    {role: 'user', content: prompt}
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

        const text=response.data.choices[0].message.content;
        let cleaned=text.trim().replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

        try
        {
            const parsed=JSON.parse(cleaned);
            return {
                score: typeof parsed.score==='number'? Math.min(Math.max(parsed.score, 0), 100):50,
                reasoning: parsed.reasoning||'Analysis completed',
                signals: Array.isArray(parsed.signals)? parsed.signals:[]
            };
        } catch (e)
        {
            console.error('Failed to parse AI detection response:', e);
            return {score: 50, reasoning: 'Could not parse analysis', signals: []};
        }
    }

    /**
     * Map score to verdict
     */
    getVerdict(score)
    {
        if (score<=20) return {label: 'Human Written', confidence: 'High', color: '#43e97b'};
        if (score<=40) return {label: 'Likely Human', confidence: 'Medium', color: '#a8e063'};
        if (score<=60) return {label: 'Uncertain', confidence: 'Low', color: '#ffc107'};
        if (score<=80) return {label: 'Likely AI-Generated', confidence: 'Medium', color: '#ff9800'};
        return {label: 'AI-Generated', confidence: 'High', color: '#ff5252'};
    }

    /**
     * Generate actionable suggestions based on detection
     */
    getSuggestions(score, heuristic, behavior, aiAnalysis)
    {
        const suggestions=[];

        if (behavior.score>30)
        {
            suggestions.push('Multiple paste attempts and tab switches indicate external code copying.');
        }
        if (heuristic.signals.some(s => s.signal.includes('comment')))
        {
            suggestions.push('Code contains comment patterns typical of AI generation.');
        }
        if (heuristic.signals.some(s => s.signal.includes('docstring')))
        {
            suggestions.push('Comprehensive docstrings on all functions is unusual for timed challenges.');
        }
        if (behavior.signals.some(s => s.signal.includes('fast')))
        {
            suggestions.push('Solution was completed unusually quickly for the code length.');
        }
        if (score>60)
        {
            suggestions.push('Consider asking the candidate to explain their approach verbally.');
        }

        return suggestions;
    }
}

module.exports=new AIDetector();
