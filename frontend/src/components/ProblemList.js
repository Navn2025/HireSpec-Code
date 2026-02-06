import React, {useState, useEffect} from 'react';
import axios from 'axios';
import './ProblemList.css';

const API_URL='http://localhost:5000/api';

const ProblemList=({onSelectProblem, selectedProblemId}) =>
{
    const [problems, setProblems]=useState([]);
    const [filters, setFilters]=useState({
        difficulty: '',
        company: '',
        topics: [],
        domain: ''
    });
    const [availableFilters, setAvailableFilters]=useState({
        difficulties: [],
        companies: [],
        topics: [],
        domains: []
    });
    const [showFilters, setShowFilters]=useState(false);
    const [loading, setLoading]=useState(true);
    const [showAIModal, setShowAIModal]=useState(false);
    const [aiGenerating, setAiGenerating]=useState(false);
    const [aiConfig, setAiConfig]=useState({
        difficulty: 'Medium',
        topics: ['Arrays'],
        language: 'python'
    });

    useEffect(() =>
    {
        loadFilters();
        loadProblems();
    }, []);

    useEffect(() =>
    {
        loadProblems();
    }, [filters]);

    const loadFilters=async () =>
    {
        try
        {
            const response=await axios.get(`${API_URL}/questions/filters`);
            setAvailableFilters(response.data.filters);
        } catch (error)
        {
            console.error('Failed to load filters:', error);
        }
    };

    const loadProblems=async () =>
    {
        setLoading(true);
        try
        {
            const params=new URLSearchParams();
            if (filters.difficulty) params.append('difficulty', filters.difficulty);
            if (filters.company) params.append('company', filters.company);
            if (filters.domain) params.append('domain', filters.domain);
            if (filters.topics.length>0) params.append('topics', filters.topics.join(','));

            const response=await axios.get(`${API_URL}/questions?${params.toString()}`);
            setProblems(response.data.questions||[]);
        } catch (error)
        {
            console.error('Failed to load problems:', error);
        } finally
        {
            setLoading(false);
        }
    };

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

    const clearFilters=() =>
    {
        setFilters({
            difficulty: '',
            company: '',
            topics: [],
            domain: ''
        });
    };

    const handleGenerateAIQuestion=async () =>
    {
        setAiGenerating(true);
        try
        {
            const response=await axios.post(`${API_URL}/ai-questions/generate`, aiConfig);
            if (response.data.success)
            {
                const aiQuestion=response.data.question;
                // Add to problems list at the top
                setProblems(prev => [aiQuestion, ...prev]);
                // Automatically select the AI-generated question and pass it as parameter
                onSelectProblem(aiQuestion.id, aiQuestion);
                setShowAIModal(false);
                alert('✨ AI Question Generated Successfully!');
            }
        } catch (error)
        {
            console.error('Failed to generate AI question:', error);
            alert('Failed to generate AI question: '+(error.response?.data?.error||error.message));
        } finally
        {
            setAiGenerating(false);
        }
    };

    return (
        <div className="problem-list-container">
            <div className="problem-list-header">
                <h2>Problems</h2>
                <div className="header-actions">
                    <button
                        className="ai-generate-btn"
                        onClick={() => setShowAIModal(true)}
                        title="Generate AI Question"
                    >
                        ✨ AI
                    </button>
                    <button
                        className="filter-toggle"
                        onClick={() => setShowFilters(!showFilters)}
                    >
                        {showFilters? '✕':'⚙️'}
                    </button>
                </div>
            </div>

            {showFilters&&(
                <div className="filters-panel">
                    <div className="filter-group-small">
                        <label>Difficulty</label>
                        <select
                            value={filters.difficulty}
                            onChange={(e) => setFilters({...filters, difficulty: e.target.value})}
                        >
                            <option value="">All</option>
                            {availableFilters.difficulties.map(diff => (
                                <option key={diff} value={diff}>{diff}</option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group-small">
                        <label>Company</label>
                        <select
                            value={filters.company}
                            onChange={(e) => setFilters({...filters, company: e.target.value})}
                        >
                            <option value="">All</option>
                            {availableFilters.companies.map(company => (
                                <option key={company} value={company}>
                                    {company.charAt(0).toUpperCase()+company.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button className="clear-filters-btn" onClick={clearFilters}>
                        Clear Filters
                    </button>
                </div>
            )}

            <div className="problems-list">
                {loading? (
                    <div className="loading-state">Loading problems...</div>
                ):problems.length===0? (
                    <div className="empty-state">No problems found</div>
                ):(
                    problems.map((problem, index) => (
                        <div
                            key={problem.id}
                            className={`problem-item ${selectedProblemId===problem.id? 'active':''}`}
                            onClick={() =>
                            {
                                // Pass problem object if it's AI-generated
                                const isAI=problem.id.toString().startsWith('ai_');
                                onSelectProblem(problem.id, isAI? problem:null);
                            }}
                        >
                            <div className="problem-number">{index+1}.</div>
                            <div className="problem-info">
                                <div className="problem-title-row">
                                    <span className="problem-title">{problem.title}</span>
                                </div>
                                <div className="problem-meta-row">
                                    <span
                                        className="problem-difficulty"
                                        style={{color: getDifficultyColor(problem.difficulty)}}
                                    >
                                        {problem.difficulty}
                                    </span>
                                    <span className="problem-topics">
                                        {problem.topics.slice(0, 2).join(', ')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* AI Question Generation Modal */}
            {showAIModal&&(
                <div className="ai-modal-overlay" onClick={() => setShowAIModal(false)}>
                    <div className="ai-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>✨ Generate AI Question</h3>
                            <button className="close-btn" onClick={() => setShowAIModal(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Difficulty</label>
                                <select
                                    value={aiConfig.difficulty}
                                    onChange={(e) => setAiConfig({...aiConfig, difficulty: e.target.value})}
                                >
                                    <option value="Easy">Easy</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Hard">Hard</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Topics (select up to 3)</label>
                                <div className="topic-chips">
                                    {['Arrays', 'Strings', 'Hash Table', 'Dynamic Programming', 'Trees', 'Graphs', 'Sorting', 'Binary Search'].map(topic => (
                                        <button
                                            key={topic}
                                            className={`topic-chip ${aiConfig.topics.includes(topic)? 'active':''}`}
                                            onClick={() =>
                                            {
                                                if (aiConfig.topics.includes(topic))
                                                {
                                                    setAiConfig({...aiConfig, topics: aiConfig.topics.filter(t => t!==topic)});
                                                } else if (aiConfig.topics.length<3)
                                                {
                                                    setAiConfig({...aiConfig, topics: [...aiConfig.topics, topic]});
                                                }
                                            }}
                                        >
                                            {topic}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Language</label>
                                <select
                                    value={aiConfig.language}
                                    onChange={(e) => setAiConfig({...aiConfig, language: e.target.value})}
                                >
                                    <option value="python">Python</option>
                                    <option value="javascript">JavaScript</option>
                                    <option value="java">Java</option>
                                    <option value="cpp">C++</option>
                                </select>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="cancel-btn" onClick={() => setShowAIModal(false)}>Cancel</button>
                            <button
                                className="generate-btn"
                                onClick={handleGenerateAIQuestion}
                                disabled={aiGenerating||aiConfig.topics.length===0}
                            >
                                {aiGenerating? '⏳ Generating...':'✨ Generate Question'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProblemList;
