import React from 'react';
import './TestResultsDisplay.css';

const TestResultsDisplay=({results, question}) =>
{
    if (!results)
    {
        return (
            <div className="test-results-empty">
                <p>Submit your code to see test results...</p>
            </div>
        );
    }

    const {passedTests, totalTests, hiddenPassed, hiddenTotal, visibleTests, allPassed}=results;

    return (
        <div className="test-results-display">
            {/* Summary Header */}
            <div className={`results-summary ${allPassed? 'success':'failure'}`}>
                <div className="summary-icon">
                    {allPassed? '✅':'❌'}
                </div>
                <div className="summary-text">
                    <h3>{allPassed? 'Accepted':'Wrong Answer'}</h3>
                    <p>
                        {passedTests} / {totalTests} test cases passed
                    </p>
                </div>
                <div className="summary-stats">
                    <div className="stat-item">
                        <span className="stat-label">Visible</span>
                        <span className="stat-value">
                            {visibleTests? visibleTests.filter(t => t.passed).length:0} / {visibleTests?.length||0}
                        </span>
                    </div>
                    {hiddenTotal>0&&(
                        <div className="stat-item">
                            <span className="stat-label">Hidden</span>
                            <span className="stat-value">
                                {hiddenPassed} / {hiddenTotal}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Test Cases List */}
            {visibleTests&&visibleTests.length>0&&(
                <div className="test-cases-list">
                    <h4 className="test-cases-title">Test Cases</h4>
                    {visibleTests.map((test, index) => (
                        <div key={index} className={`test-case-card ${test.passed? 'passed':'failed'}`}>
                            <div className="test-case-header">
                                <div className="test-case-number">
                                    <span className={`status-icon ${test.passed? 'pass':'fail'}`}>
                                        {test.passed? '✓':'✗'}
                                    </span>
                                    <span className="case-label">Test Case {test.caseNumber}</span>
                                </div>
                                <div className="test-case-time">
                                    <span className="time-icon">⏱</span>
                                    {test.executionTime}ms
                                </div>
                            </div>

                            <div className="test-case-body">
                                <div className="test-section">
                                    <label>Input:</label>
                                    <div className="code-block">
                                        <code>{formatInput(test.input)}</code>
                                    </div>
                                </div>

                                <div className="test-section">
                                    <label>Expected Output:</label>
                                    <div className="code-block expected">
                                        <code>{formatOutput(test.expectedOutput)}</code>
                                    </div>
                                </div>

                                <div className="test-section">
                                    <label>Your Output:</label>
                                    <div className={`code-block ${test.passed? 'correct':'incorrect'}`}>
                                        <code>{formatOutput(test.actualOutput)}</code>
                                    </div>
                                </div>

                                {test.error&&(
                                    <div className="test-section error">
                                        <label>Error:</label>
                                        <div className="error-message">
                                            <code>{test.error}</code>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Hidden Tests Info */}
            {hiddenTotal>0&&(
                <div className="hidden-tests-info">
                    <div className="info-icon">🔒</div>
                    <div className="info-text">
                        <strong>{hiddenTotal} hidden test cases</strong>
                        <p>
                            {hiddenPassed===hiddenTotal
                                ? 'All hidden tests passed! ✓'
                                :`${hiddenPassed} passed, ${hiddenTotal-hiddenPassed} failed`}
                        </p>
                    </div>
                </div>
            )}

            {/* Tips for Failed Tests */}
            {!allPassed&&(
                <div className="tips-section">
                    <h4>💡 Tips to Improve</h4>
                    <ul>
                        <li>Check edge cases (empty input, single element, large numbers)</li>
                        <li>Review the problem constraints carefully</li>
                        <li>Test your solution with custom inputs</li>
                        <li>Consider time and space complexity</li>
                    </ul>
                </div>
            )}
        </div>
    );
};

// Helper functions
function formatInput(input)
{
    if (Array.isArray(input))
    {
        return input.map(item => JSON.stringify(item)).join(', ');
    }
    return JSON.stringify(input);
}

function formatOutput(output)
{
    if (output===null||output===undefined)
    {
        return 'null';
    }
    if (typeof output==='string'&&output.includes('\n'))
    {
        return output;
    }
    return JSON.stringify(output);
}

export default TestResultsDisplay;
