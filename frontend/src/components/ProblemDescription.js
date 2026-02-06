import React, {useState} from 'react';
import './ProblemDescription.css';

const ProblemDescription=({question}) =>
{
    const [activeTab, setActiveTab]=useState('description');
    const [showHints, setShowHints]=useState(false);
    const [hintsRevealed, setHintsRevealed]=useState([]);

    if (!question)
    {
        return (
            <div className="problem-description-container">
                <div className="no-problem-selected">
                    <h3>👈 Select a problem from the list to get started</h3>
                    <p>Choose any problem to see its description and start coding</p>
                </div>
            </div>
        );
    }

    const getDifficultyColor=(difficulty) =>
    {
        switch (difficulty)
        {
            case 'easy': return '#00b8a3';
            case 'medium': return '#ffc01e';
            case 'hard': return '#ff375f';
            default: return '#666';
        }
    };

    const revealHint=(index) =>
    {
        if (!hintsRevealed.includes(index))
        {
            setHintsRevealed([...hintsRevealed, index]);
        }
    };

    return (
        <div className="problem-description-container">
            <div className="problem-desc-header">
                <h1 className="problem-desc-title">{question.title}</h1>
                <span
                    className="difficulty-pill"
                    style={{color: getDifficultyColor(question.difficulty)}}
                >
                    {question.difficulty}
                </span>
            </div>

            <div className="problem-tabs">
                <button
                    className={`tab-btn ${activeTab==='description'? 'active':''}`}
                    onClick={() => setActiveTab('description')}
                >
                    Description
                </button>
                <button
                    className={`tab-btn ${activeTab==='hints'? 'active':''}`}
                    onClick={() => setActiveTab('hints')}
                >
                    Hints ({question.hints?.length||0})
                </button>
            </div>

            <div className="problem-desc-content">
                {activeTab==='description'&&(
                    <>
                        <div className="description-text">
                            {question.description}
                        </div>

                        {question.totalTestCases&&(
                            <div className="test-info-box">
                                📝 {question.totalTestCases} test cases ({question.visibleTestCases} visible, {question.totalTestCases-question.visibleTestCases} hidden)
                            </div>
                        )}

                        {question.examples&&question.examples.length>0&&(
                            <div className="examples-section">
                                {question.examples.map((example, index) => (
                                    <div key={index} className="example-box-compact">
                                        <div className="example-header-compact">Example {index+1}</div>
                                        <div className="example-body">
                                            <div><strong>Input:</strong> {example.input}</div>
                                            <div><strong>Output:</strong> {example.output}</div>
                                            {example.explanation&&(
                                                <div className="example-explanation-compact">
                                                    <strong>Explanation:</strong> {example.explanation}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {question.constraints&&question.constraints.length>0&&(
                            <div className="constraints-section">
                                <h4>Constraints:</h4>
                                <ul>
                                    {question.constraints.map((constraint, index) => (
                                        <li key={index}>{constraint}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </>
                )}

                {activeTab==='hints'&&(
                    <div className="hints-section-compact">
                        {!showHints? (
                            <div className="hints-locked">
                                <p>💡 Hints are available to help you solve this problem.</p>
                                <button
                                    onClick={() => setShowHints(true)}
                                    className="unlock-hints-btn"
                                >
                                    Unlock Hints
                                </button>
                            </div>
                        ):(
                            <>
                                <div className="hints-warning-compact">
                                    ⚠️ Try solving without hints first! Reveal hints one at a time if needed.
                                </div>
                                {question.hints?.map((hint, index) => (
                                    <div key={index} className="hint-item-compact">
                                        <div className="hint-header-compact">Hint {index+1}</div>
                                        {hintsRevealed.includes(index)? (
                                            <div className="hint-text">{hint}</div>
                                        ):(
                                            <button
                                                onClick={() => revealHint(index)}
                                                className="reveal-hint-btn-compact"
                                            >
                                                Click to reveal
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProblemDescription;
