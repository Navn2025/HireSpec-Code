import React, {useState} from 'react';
import './ProblemDisplay.css';

const ProblemDisplay=({question, onClose, onLoadStarterCode}) =>
{
    const [showHints, setShowHints]=useState(false);
    const [hintsRevealed, setHintsRevealed]=useState([]);

    if (!question) return null;

    const getDifficultyColor=(difficulty) =>
    {
        switch (difficulty)
        {
            case 'easy': return '#43e97b';
            case 'medium': return '#ffc107';
            case 'hard': return '#ff5252';
            default: return '#e0e0e0';
        }
    };

    const revealHint=(index) =>
    {
        if (!hintsRevealed.includes(index))
        {
            setHintsRevealed([...hintsRevealed, index]);
        }
    };

    const handleLoadStarterCode=(language) =>
    {
        const starterCode=question.starterCode[language];
        if (starterCode&&onLoadStarterCode)
        {
            onLoadStarterCode(starterCode, language);
        }
    };

    return (
        <div className="problem-display">
            <div className="problem-header">
                <div className="problem-title-section">
                    <h2 className="problem-title">{question.title}</h2>
                    <span
                        className="difficulty-badge-large"
                        style={{backgroundColor: getDifficultyColor(question.difficulty)}}
                    >
                        {question.difficulty}
                    </span>
                </div>

                {onClose&&(
                    <button onClick={onClose} className="close-problem-btn">✕</button>
                )}
            </div>

            <div className="problem-tags">
                <div className="tag-group">
                    <span className="tag-label">Domain:</span>
                    <span className="domain-tag-large">
                        {question.domain.split('-').map(w => w.charAt(0).toUpperCase()+w.slice(1)).join(' ')}
                    </span>
                </div>

                {question.companies&&question.companies.length>0&&(
                    <div className="tag-group">
                        <span className="tag-label">Companies:</span>
                        <div className="tags-list">
                            {question.companies.map(company => (
                                <span key={company} className="company-tag">
                                    {company.charAt(0).toUpperCase()+company.slice(1)}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {question.topics&&question.topics.length>0&&(
                    <div className="tag-group">
                        <span className="tag-label">Topics:</span>
                        <div className="tags-list">
                            {question.topics.map(topic => (
                                <span key={topic} className="topic-tag-large">
                                    {topic.split('-').map(w => w.charAt(0).toUpperCase()+w.slice(1)).join(' ')}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <div className="problem-content">
                <section className="problem-section">
                    <h3>Description</h3>
                    <p className="problem-description">{question.description}</p>

                    {question.totalTestCases&&(
                        <div className="test-case-info">
                            <span>📝 Your solution will be tested against <strong>{question.totalTestCases} test cases</strong></span>
                            {question.visibleTestCases>0&&(
                                <span> ({question.visibleTestCases} visible, {question.totalTestCases-question.visibleTestCases} hidden)</span>
                            )}
                        </div>
                    )}
                </section>

                {question.examples&&question.examples.length>0&&(
                    <section className="problem-section">
                        <h3>Examples</h3>
                        {question.examples.map((example, index) => (
                            <div key={index} className="example-box">
                                <div className="example-header">Example {index+1}</div>
                                <div className="example-content">
                                    <div><strong>Input:</strong> {example.input}</div>
                                    <div><strong>Output:</strong> {example.output}</div>
                                    {example.explanation&&(
                                        <div className="example-explanation">
                                            <strong>Explanation:</strong> {example.explanation}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </section>
                )}

                {question.constraints&&question.constraints.length>0&&(
                    <section className="problem-section">
                        <h3>Constraints</h3>
                        <ul className="constraints-list">
                            {question.constraints.map((constraint, index) => (
                                <li key={index}>{constraint}</li>
                            ))}
                        </ul>
                    </section>
                )}

                {question.hints&&question.hints.length>0&&(
                    <section className="problem-section hints-section">
                        <div className="hints-header">
                            <h3>Hints</h3>
                            <button
                                onClick={() => setShowHints(!showHints)}
                                className="toggle-hints-btn"
                            >
                                {showHints? '🙈 Hide Hints':'💡 Show Hints'}
                            </button>
                        </div>

                        {showHints&&(
                            <div className="hints-container">
                                <p className="hints-warning">
                                    ⚠️ Try solving without hints first! Reveal hints one at a time if you get stuck.
                                </p>
                                {question.hints.map((hint, index) => (
                                    <div key={index} className="hint-item">
                                        <div className="hint-number">Hint {index+1}</div>
                                        {hintsRevealed.includes(index)? (
                                            <div className="hint-content revealed">
                                                {hint}
                                            </div>
                                        ):(
                                            <button
                                                onClick={() => revealHint(index)}
                                                className="reveal-hint-btn"
                                            >
                                                Click to reveal hint {index+1}
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {question.complexity&&(
                    <section className="problem-section complexity-section">
                        <h3>Expected Complexity</h3>
                        <div className="complexity-info">
                            <div className="complexity-item">
                                <span className="complexity-label">Time:</span>
                                <span className="complexity-value">{question.complexity.time}</span>
                            </div>
                            <div className="complexity-item">
                                <span className="complexity-label">Space:</span>
                                <span className="complexity-value">{question.complexity.space}</span>
                            </div>
                        </div>
                    </section>
                )}

                {question.starterCode&&(
                    <section className="problem-section">
                        <h3>Load Starter Code</h3>
                        <div className="starter-code-buttons">
                            {Object.keys(question.starterCode).map(lang => (
                                <button
                                    key={lang}
                                    onClick={() => handleLoadStarterCode(lang)}
                                    className="language-btn"
                                >
                                    {lang==='javascript'? 'JavaScript':
                                        lang==='python'? 'Python':
                                            lang==='java'? 'Java':
                                                lang==='cpp'? 'C++':lang}
                                </button>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
};

export default ProblemDisplay;
