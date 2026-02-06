import React, {useState, useEffect} from 'react';
import Editor from '@monaco-editor/react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {Prism as SyntaxHighlighter} from 'react-syntax-highlighter';
import {vscDarkPlus} from 'react-syntax-highlighter/dist/esm/styles/prism';
import useAntiCheatMonitor from './components/AntiCheatMonitor';
import LiveViolationCounter from './components/LiveViolationCounter';
import ProblemList from './components/ProblemList';
import ProblemDescription from './components/ProblemDescription';
import TestResultsDisplay from './components/TestResultsDisplay';
import './App.css';

const API_URL='http://localhost:5000/api';

function App()
{
    const [code, setCode]=useState('# Select a problem to start coding');
    const [language, setLanguage]=useState('python');
    const [input, setInput]=useState('');
    const [output, setOutput]=useState('');
    const [loading, setLoading]=useState(false);
    const [analyzing, setAnalyzing]=useState(false);
    const [analysis, setAnalysis]=useState(null);
    const [markdown, setMarkdown]=useState('');
    const [activeTab, setActiveTab]=useState('output');
    const [executionResult, setExecutionResult]=useState(null);
    const [testResults, setTestResults]=useState(null);

    // Question practice system
    const [currentQuestion, setCurrentQuestion]=useState(null);
    const [userId]=useState('user_'+Date.now());
    const [aiGeneratedQuestions, setAiGeneratedQuestions]=useState([]);

    // AI detection
    const [aiDetection, setAiDetection]=useState(null);
    const [detecting, setDetecting]=useState(false);

    // Anti-cheat system
    const [antiCheatEnabled, setAntiCheatEnabled]=useState(false);
    const [strictMode, setStrictMode]=useState(false);
    const [sessionId, setSessionId]=useState(null);
    const [showAntiCheatPanel, setShowAntiCheatPanel]=useState(false);
    const [isFullscreen, setIsFullscreen]=useState(false);

    const antiCheat=useAntiCheatMonitor({
        enabled: antiCheatEnabled,
        strictMode: strictMode,
        onViolation: async (violation) =>
        {
            console.warn('Violation detected:', violation);

            // Report to backend
            if (sessionId)
            {
                try
                {
                    await axios.post(`${API_URL}/session/violation`, {
                        sessionId,
                        violationType: violation.type,
                        details: violation.details
                    });
                } catch (error)
                {
                    console.error('Failed to report violation:', error);
                }
            }

            // Auto-submit if too many violations in strict mode
            if (strictMode&&antiCheat.getTotalViolations()>15)
            {
                alert('Too many violations detected. Test terminated.');
                await handleCompleteSession();
            }
        }
    });

    // Live metrics update - refresh every second when anti-cheat is active
    useEffect(() =>
    {
        if (!antiCheatEnabled) return;

        const interval=setInterval(() =>
        {
            // Force re-render to update live metrics display
            setShowAntiCheatPanel(prev => prev);
        }, 1000);

        return () => clearInterval(interval);
    }, [antiCheatEnabled]);

    // Track fullscreen changes (e.g. user presses Escape)
    useEffect(() =>
    {
        const handleFullscreenChange=() =>
        {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    const languages=[
        {id: 'python', name: 'Python', example: 'print("Hello, World!")'},
        {id: 'javascript', name: 'JavaScript', example: 'console.log("Hello, World!");'},
        {id: 'java', name: 'Java', example: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello, World!");\n  }\n}'},
        {id: 'cpp', name: 'C++', example: '#include <iostream>\nusing namespace std;\n\nint main() {\n  cout << "Hello, World!" << endl;\n  return 0;\n}'},
        {id: 'c', name: 'C', example: '#include <stdio.h>\n\nint main() {\n  printf("Hello, World!\\n");\n  return 0;\n}'}
    ];

    const handleLanguageChange=(newLanguage) =>
    {
        setLanguage(newLanguage);
        const lang=languages.find(l => l.id===newLanguage);
        if (lang)
        {
            setCode(lang.example);
        }
    };

    const handleRunCode=async () =>
    {
        setLoading(true);
        setOutput('');
        setActiveTab('output');

        try
        {
            const response=await axios.post(`${API_URL}/code/execute`, {
                code,
                language,
                input,
                sessionId
            });

            setExecutionResult(response.data);

            if (response.data.hasError)
            {
                setOutput(`❌ Error:\n${response.data.errors}`);
            } else
            {
                setOutput(`✅ Success (${response.data.executionTime}ms)\n\n${response.data.output||'No output'}`);
            }

            // Update metrics if anti-cheat is enabled
            if (sessionId&&antiCheatEnabled)
            {
                const metrics=antiCheat.getMetrics();
                await axios.post(`${API_URL}/session/metrics`, {
                    sessionId,
                    metrics
                }).catch(err => console.warn('Failed to update metrics:', err));
            }
        } catch (error)
        {
            if (error.response?.status===429)
            {
                setOutput(`⏱️ Cooldown Active:\n${error.response.data.message}`);
            } else
            {
                setOutput(`❌ Execution Failed:\n${error.response?.data?.message||error.message}`);
            }
        } finally
        {
            setLoading(false);
        }
    };

    const handleStartSession=async () =>
    {
        try
        {
            const response=await axios.post(`${API_URL}/session/create`, {
                userId: 'user_'+Date.now(),
                problemId: 'coding_challenge',
                timeLimit: null, // Set to milliseconds if needed
                maxSubmissions: 20
            });

            setSessionId(response.data.session.sessionId);
            setAntiCheatEnabled(true);
            alert('Anti-cheat session started! \\n\\n'+
                'Monitoring: Tab switches, focus loss, paste attempts, DevTools, and more.\\n'+
                (strictMode? 'STRICT MODE: Some features are restricted.':'MONITORING MODE: Tracking only.'));
        } catch (error)
        {
            alert('Failed to start session: '+error.message);
        }
    };

    const handleCompleteSession=async () =>
    {
        if (!sessionId) return;

        try
        {
            const response=await axios.post(`${API_URL}/session/complete`, {
                sessionId
            });

            const summary=response.data.summary;
            alert(`Session Completed!\\n\\n`+
                `Duration: ${Math.round(summary.duration/1000)}s\\n`+
                `Submissions: ${summary.submissionCount}\\n`+
                `Total Violations: ${summary.totalViolations}\\n`+
                `Trust Score: ${summary.trustScore}/100`);

            setSessionId(null);
            setAntiCheatEnabled(false);
        } catch (error)
        {
            alert('Failed to complete session: '+error.message);
        }
    };

    const handleAnalyzeCode=async () =>
    {
        setAnalyzing(true);
        setActiveTab('analysis');

        try
        {
            const response=await axios.post(`${API_URL}/analysis/analyze`, {
                code,
                language,
                executionResult
            });

            setAnalysis(response.data.analysis);
        } catch (error)
        {
            setAnalysis({
                mistakes: [],
                suggestions: [{
                    category: 'error',
                    title: 'Analysis Failed',
                    description: error.response?.data?.message||error.message,
                    codeExample: null
                }],
                qualityScore: 0
            });
        } finally
        {
            setAnalyzing(false);
        }
    };

    const handleGenerateReport=async () =>
    {
        if (!analysis)
        {
            await handleAnalyzeCode();
        }

        try
        {
            const response=await axios.post(`${API_URL}/reports/generate`, {
                code,
                language,
                executionResult,
                analysis
            });

            setMarkdown(response.data.markdown);
            setActiveTab('report');
        } catch (error)
        {
            alert('Failed to generate report: '+(error.response?.data?.message||error.message));
        }
    };

    const handleDownloadReport=() =>
    {
        if (!markdown) return;

        const blob=new Blob([markdown], {type: 'text/markdown'});
        const url=URL.createObjectURL(blob);
        const a=document.createElement('a');
        a.href=url;
        a.download=`code_report_${Date.now()}.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleQuestionSelect=async (questionId, aiQuestion=null) =>
    {
        try
        {
            let question;

            // Check if it's an AI-generated question
            if (questionId.toString().startsWith('ai_'))
            {
                if (aiQuestion)
                {
                    question=aiQuestion;
                } else
                {
                    // Find in stored AI questions
                    question=aiGeneratedQuestions.find(q => q.id===questionId);
                    if (!question)
                    {
                        alert('AI-generated question not found. Please generate it again.');
                        return;
                    }
                }
            } else
            {
                // Fetch from backend for regular questions
                const response=await axios.get(`${API_URL}/questions/${questionId}`);
                if (response.data.success)
                {
                    question=response.data.question;
                } else
                {
                    throw new Error('Failed to load question');
                }
            }

            setCurrentQuestion(question);

            // Clear previous results when switching questions
            setTestResults(null);
            setAnalysis(null);
            setAiDetection(null);
            setMarkdown('');
            setExecutionResult(null);

            // Load starter code automatically
            if (question.starterCode&&question.starterCode[language])
            {
                setCode(question.starterCode[language]);
            } else if (question.starterCode)
            {
                // If current language not available, load first available
                const firstLang=Object.keys(question.starterCode)[0];
                setLanguage(firstLang);
                setCode(question.starterCode[firstLang]);
            }

            setOutput('');
            setActiveTab('output');
        } catch (error)
        {
            console.error('Failed to load question:', error);
            alert('Failed to load question: '+error.message);
        }
    };

    const handleLoadStarterCode=(starterCode, lang) =>
    {
        setCode(starterCode);
        setLanguage(lang);
    };

    const handleSubmitSolution=async () =>
    {
        if (!currentQuestion)
        {
            alert('No question selected. Please select a question first.');
            return;
        }

        setLoading(true);
        setOutput('Running test cases...');
        setActiveTab('output');

        try
        {
            let responseData;

            // Check if it's an AI-generated question
            if (currentQuestion.id.toString().startsWith('ai_')&&currentQuestion.isAIGenerated)
            {
                // For AI questions, send test cases directly to ai-questions route
                const response=await axios.post(`${API_URL}/ai-questions/run-tests`, {
                    code,
                    language,
                    testCases: currentQuestion.testCases,
                    functionName: currentQuestion.functionName
                });
                responseData=response.data;
            } else
            {
                // For regular questions, use normal submit
                const response=await axios.post(`${API_URL}/questions/submit`, {
                    userId,
                    questionId: currentQuestion.id,
                    language,
                    code
                });
                responseData=response.data;
            }

            if (responseData.success)
            {
                const {solved, results, message}=responseData;

                // Store test results for TestResultsDisplay component
                setTestResults(results);
                setOutput(message);

                // Automatically run AI detection on submission and switch to detection tab
                runAIDetection(true);

                // Disable anti-cheat monitoring after submission
                if (antiCheatEnabled)
                {
                    setAntiCheatEnabled(false);
                }

                // Show modal for solved
                if (solved)
                {
                    setTimeout(() =>
                    {
                        alert(`🎉 Accepted!\n\n`+
                            `Problem: ${currentQuestion.title}\n`+
                            `Difficulty: ${currentQuestion.difficulty}\n`+
                            `All test cases passed!`);
                    }, 500);
                }
            }
        } catch (error)
        {
            setOutput(`❌ Submission Failed:\n${error.response?.data?.message||error.message}`);
            console.error('Failed to submit solution:', error);
        } finally
        {
            setLoading(false);
        }
    };

    const runAIDetection=async (autoSwitch=false) =>
    {
        setDetecting(true);
        if (autoSwitch) setActiveTab('detection');
        try
        {
            const metrics=antiCheatEnabled? antiCheat.getMetrics():{};
            const violations=antiCheatEnabled? antiCheat.violations:{};
            const behaviorMetrics={
                ...violations,
                totalKeystrokes: metrics.totalKeystrokes||0,
                codeLength: code.length,
                solveDuration: metrics.sessionDuration? Math.round(metrics.sessionDuration/1000):0
            };

            const response=await axios.post(`${API_URL}/analysis/detect-ai`, {
                code,
                language,
                behaviorMetrics
            });

            if (response.data.success)
            {
                setAiDetection(response.data.detection);
                if (autoSwitch) setActiveTab('detection');
            }
        } catch (error)
        {
            console.error('AI detection failed:', error);
        } finally
        {
            setDetecting(false);
        }
    };

    return (
        <div className="App leetcode-layout">
            <header className="header-leetcode">
                <div className="header-left">
                    <h1>💻 LeetCode Style Platform</h1>
                </div>
                <div className="header-right">
                    {antiCheatEnabled&&(
                        <>
                            <LiveViolationCounter
                                violations={antiCheat.violations}
                                totalViolations={antiCheat.getTotalViolations()}
                                metrics={antiCheat.getMetrics()}
                                compact={true}
                            />
                            <button
                                onClick={() => setShowAntiCheatPanel(!showAntiCheatPanel)}
                                className="violations-toggle"
                            >
                                {showAntiCheatPanel? '▼':'►'} Violations
                            </button>
                        </>
                    )}
                    {!antiCheatEnabled&&(
                        <button onClick={handleStartSession} className="start-anticheat-btn">
                            🛡️ Enable Protection
                        </button>
                    )}
                    <button
                        onClick={() =>
                        {
                            if (!document.fullscreenElement)
                            {
                                document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(err => console.warn(err));
                            } else
                            {
                                document.exitFullscreen().then(() => setIsFullscreen(false)).catch(err => console.warn(err));
                            }
                        }}
                        className="fullscreen-toggle"
                        title={isFullscreen? 'Exit Fullscreen':'Enter Fullscreen'}
                    >
                        {isFullscreen? '✖ Exit FS':'⛶ Fullscreen'}
                    </button>
                </div>
            </header>

            {/* Expandable Violations Panel */}
            {showAntiCheatPanel&&antiCheatEnabled&&(
                <div className="violations-panel-expanded">
                    <LiveViolationCounter
                        violations={antiCheat.violations}
                        totalViolations={antiCheat.getTotalViolations()}
                        metrics={antiCheat.getMetrics()}
                        compact={false}
                    />
                </div>
            )}

            <div className="main-container-leetcode">
                {/* Left Sidebar - Problem List */}
                <div className="problem-list-sidebar">
                    <ProblemList
                        onSelectProblem={(id, aiQ) =>
                        {
                            if (aiQ)
                            {
                                setAiGeneratedQuestions(prev =>
                                {
                                    const exists=prev.find(q => q.id===aiQ.id);
                                    return exists? prev:[aiQ, ...prev];
                                });
                            }
                            handleQuestionSelect(id, aiQ);
                        }}
                        selectedProblemId={currentQuestion?.id}
                    />
                </div>

                {/* Middle Section - Problem Description + Editor */}
                <div className="problem-workspace">
                    {/* Problem Description */}
                    <div className="problem-desc-panel">
                        <ProblemDescription question={currentQuestion} />
                    </div>

                    {/* Code Editor */}
                    <div className="editor-panel">
                        <div className="editor-toolbar">
                            <select
                                value={language}
                                onChange={(e) => handleLanguageChange(e.target.value)}
                                className="language-select-compact"
                                disabled={!currentQuestion}
                            >
                                {languages.map(lang => (
                                    <option key={lang.id} value={lang.id}>{lang.name}</option>
                                ))}
                            </select>

                            <div className="toolbar-actions">
                                <button
                                    onClick={currentQuestion? handleSubmitSolution:handleRunCode}
                                    disabled={loading||!currentQuestion}
                                    className="btn-submit-leetcode"
                                >
                                    {loading? '⏳ Running...':currentQuestion? '✅ Submit':'▶️ Run'}
                                </button>
                            </div>
                        </div>

                        <Editor
                            height="100%"
                            language={language==='cpp'? 'cpp':language}
                            value={code}
                            onChange={(value) => setCode(value||'')}
                            theme="vs-dark"
                            options={{
                                minimap: {enabled: false},
                                fontSize: 14,
                                lineNumbers: 'on',
                                roundedSelection: false,
                                scrollBeyondLastLine: false,
                                automaticLayout: true,
                                readOnly: !currentQuestion
                            }}
                        />
                    </div>
                </div>

                {/* Right Panel - Output/Results */}
                <div className="output-sidebar">
                    <div className="output-tabs-leetcode">
                        <button
                            className={`output-tab ${activeTab==='output'? 'active':''}`}
                            onClick={() => setActiveTab('output')}
                        >
                            Testcase
                        </button>
                        <button
                            className={`output-tab ${activeTab==='analysis'? 'active':''}`}
                            onClick={() => setActiveTab('analysis')}
                        >
                            AI Analysis
                        </button>
                        <button
                            className={`output-tab ${activeTab==='detection'? 'active':''}`}
                            onClick={() => setActiveTab('detection')}
                        >
                            {detecting? '🔄':'🛡️'} AI Detection
                            {aiDetection&&(
                                <span className="detection-badge" style={{backgroundColor: aiDetection.color, marginLeft: 6, padding: '1px 6px', borderRadius: 8, fontSize: 11}}>
                                    {aiDetection.finalScore}
                                </span>
                            )}
                        </button>
                    </div>

                    <div className="output-content-leetcode">
                        {activeTab==='output'&&(
                            <div className="testcase-panel">
                                <TestResultsDisplay results={testResults} question={currentQuestion} />
                                {/* Inline AI Detection Summary after submission */}
                                {(aiDetection||detecting)&&(
                                    <div style={{marginTop: 12, padding: '10px 14px', backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 6, borderLeft: `4px solid ${aiDetection?.color||'#888'}`}}>
                                        {detecting? (
                                            <div style={{color: '#aaa', fontSize: 13}}>🔍 Detecting AI-generated code...</div>
                                        ):aiDetection&&(
                                            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                                                <div>
                                                    <span style={{fontWeight: 'bold', color: aiDetection.color, fontSize: 14}}>🛡️ {aiDetection.verdict}</span>
                                                    <span style={{color: '#888', marginLeft: 10, fontSize: 12}}>Score: {aiDetection.finalScore}/100 | {aiDetection.confidence}</span>
                                                </div>
                                                <button onClick={() => setActiveTab('detection')} style={{background: 'none', border: '1px solid #555', color: '#aaa', padding: '3px 10px', borderRadius: 4, cursor: 'pointer', fontSize: 12}}>Details →</button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab==='detection'&&(
                            <div className="analysis-panel-leetcode">
                                {detecting? (
                                    <div className="loading-leetcode">🔍 Analyzing code origin...</div>
                                ):aiDetection? (
                                    <div className="ai-detection-results">
                                        <div className="detection-verdict" style={{borderLeft: `4px solid ${aiDetection.color}`, padding: '12px', marginBottom: 12, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 4}}>
                                            <div style={{fontSize: 18, fontWeight: 'bold', color: aiDetection.color}}>{aiDetection.verdict}</div>
                                            <div style={{fontSize: 13, color: '#aaa', marginTop: 4}}>Confidence: {aiDetection.confidence} | Score: {aiDetection.finalScore}/100</div>
                                            <div style={{marginTop: 8, height: 8, backgroundColor: '#333', borderRadius: 4, overflow: 'hidden'}}>
                                                <div style={{width: `${aiDetection.finalScore}%`, height: '100%', backgroundColor: aiDetection.color, borderRadius: 4, transition: 'width 0.5s'}} />
                                            </div>
                                        </div>

                                        {aiDetection.details.heuristic&&aiDetection.details.heuristic.signals.length>0&&(
                                            <div style={{marginBottom: 12}}>
                                                <h4 style={{color: '#e0e0e0', marginBottom: 6}}>📝 Code Pattern Signals</h4>
                                                {aiDetection.details.heuristic.signals.map((s, i) => (
                                                    <div key={i} style={{padding: '6px 10px', marginBottom: 4, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 4, fontSize: 13}}>
                                                        <span style={{color: '#ffc107', fontWeight: 'bold'}}>{s.signal}</span>
                                                        <span style={{color: '#888', marginLeft: 8}}>{s.detail}</span>
                                                        <span style={{color: '#666', float: 'right'}}>+{s.weight}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {aiDetection.details.behavior&&aiDetection.details.behavior.signals.length>0&&(
                                            <div style={{marginBottom: 12}}>
                                                <h4 style={{color: '#e0e0e0', marginBottom: 6}}>👁️ Behavior Signals</h4>
                                                {aiDetection.details.behavior.signals.map((s, i) => (
                                                    <div key={i} style={{padding: '6px 10px', marginBottom: 4, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 4, fontSize: 13}}>
                                                        <span style={{color: '#ff9800', fontWeight: 'bold'}}>{s.signal}</span>
                                                        <span style={{color: '#888', marginLeft: 8}}>{s.detail}</span>
                                                        <span style={{color: '#666', float: 'right'}}>+{s.weight}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {aiDetection.details.aiAnalysis&&(
                                            <div style={{marginBottom: 12}}>
                                                <h4 style={{color: '#e0e0e0', marginBottom: 6}}>🤖 AI Analysis</h4>
                                                <div style={{padding: '8px 12px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 4, fontSize: 13, color: '#ccc'}}>
                                                    {aiDetection.details.aiAnalysis.reasoning}
                                                </div>
                                            </div>
                                        )}

                                        {aiDetection.suggestions&&aiDetection.suggestions.length>0&&(
                                            <div>
                                                <h4 style={{color: '#e0e0e0', marginBottom: 6}}>⚠️ Observations</h4>
                                                {aiDetection.suggestions.map((s, i) => (
                                                    <div key={i} style={{padding: '6px 10px', marginBottom: 4, backgroundColor: 'rgba(255,152,0,0.1)', borderRadius: 4, fontSize: 13, color: '#ffcc80'}}>
                                                        {s}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <button onClick={runAIDetection} className="btn-analyze-compact" style={{marginTop: 12}}>
                                            🔄 Re-analyze
                                        </button>
                                    </div>
                                ):(
                                    <div className="empty-analysis">
                                        <p>Submit your solution or click below to check for AI-generated code</p>
                                        <button onClick={runAIDetection} className="btn-analyze-compact" disabled={!code||code.length<20}>
                                            🛡️ Detect AI Code
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab==='analysis'&&(
                            <div className="analysis-panel-leetcode">
                                {analyzing? (
                                    <div className="loading-leetcode">🔍 Analyzing with Groq AI...</div>
                                ):analysis? (
                                    <>
                                        <div className="quality-score-compact">
                                            <span className="score-label">Quality:</span>
                                            <span className="score-value">{analysis.qualityScore}/100</span>
                                            <div className="score-bar">
                                                <div className="score-fill" style={{width: `${analysis.qualityScore}%`}} />
                                            </div>
                                        </div>

                                        {analysis.mistakes&&analysis.mistakes.length>0&&(
                                            <div className="issues-compact">
                                                <h4>🐛 Issues ({analysis.mistakes.length})</h4>
                                                {analysis.mistakes.map((mistake, idx) => (
                                                    <div key={idx} className="issue-item-compact">
                                                        <div className="issue-title">{mistake.type}: {mistake.message}</div>
                                                        <div className="issue-desc">{mistake.explanation}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {analysis.suggestions&&analysis.suggestions.length>0&&(
                                            <div className="suggestions-compact">
                                                <h4>💡 Suggestions ({analysis.suggestions.length})</h4>
                                                {analysis.suggestions.map((suggestion, idx) => (
                                                    <div key={idx} className="suggestion-item-compact">
                                                        <div className="suggestion-title">{suggestion.title}</div>
                                                        <div className="suggestion-desc">{suggestion.description}</div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </>
                                ):(
                                    <div className="empty-analysis">
                                        <p>Click "AI Analysis" after running code to get insights</p>
                                        <button onClick={handleAnalyzeCode} className="btn-analyze-compact">
                                            🔍 Analyze Code
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default App;
