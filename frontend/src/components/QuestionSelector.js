import React, {useState, useEffect} from 'react';
import axios from 'axios';
import './QuestionSelector.css';

const API_URL='http://localhost:5000/api';

const QuestionSelector=({onQuestionSelect, onClose}) =>
{
    const [filters, setFilters]=useState({
        difficulties: [],
        companies: [],
        topics: [],
        domains: []
    });

    const [selectedFilters, setSelectedFilters]=useState({
        difficulty: '',
        company: '',
        topics: [],
        domain: ''
    });

    const [loading, setLoading]=useState(false);
    const [stats, setStats]=useState(null);
    const [questionsList, setQuestionsList]=useState([]);
    const [viewMode, setViewMode]=useState('random'); // 'random' or 'list'

    useEffect(() =>
    {
        loadFilters();
        loadStats();
    }, []);

    const loadFilters=async () =>
    {
        try
        {
            const response=await axios.get(`${API_URL}/questions/filters`);
            setFilters(response.data.filters);
        } catch (error)
        {
            console.error('Failed to load filters:', error);
        }
    };

    const loadStats=async () =>
    {
        try
        {
            const response=await axios.get(`${API_URL}/questions/stats/overview`);
            setStats(response.data.stats);
        } catch (error)
        {
            console.error('Failed to load stats:', error);
        }
    };

    const handleFilterChange=(filterType, value) =>
    {
        setSelectedFilters(prev => ({
            ...prev,
            [filterType]: value
        }));
    };

    const handleTopicToggle=(topic) =>
    {
        setSelectedFilters(prev => ({
            ...prev,
            topics: prev.topics.includes(topic)
                ? prev.topics.filter(t => t!==topic)
                :[...prev.topics, topic]
        }));
    };

    const clearFilters=() =>
    {
        setSelectedFilters({
            difficulty: '',
            company: '',
            topics: [],
            domain: ''
        });
    };

    const getRandomQuestion=async () =>
    {
        setLoading(true);
        try
        {
            const params=new URLSearchParams();
            if (selectedFilters.difficulty) params.append('difficulty', selectedFilters.difficulty);
            if (selectedFilters.company) params.append('company', selectedFilters.company);
            if (selectedFilters.domain) params.append('domain', selectedFilters.domain);
            if (selectedFilters.topics.length>0) params.append('topics', selectedFilters.topics.join(','));

            const response=await axios.get(`${API_URL}/questions/random?${params.toString()}`);

            if (response.data.success)
            {
                onQuestionSelect(response.data.question);
                if (onClose) onClose();
            }
        } catch (error)
        {
            if (error.response?.status===404)
            {
                alert('No questions found with selected filters. Try different combinations.');
            } else
            {
                alert('Failed to get question: '+error.message);
            }
        } finally
        {
            setLoading(false);
        }
    };

    const loadQuestionsList=async () =>
    {
        setLoading(true);
        try
        {
            const params=new URLSearchParams();
            if (selectedFilters.difficulty) params.append('difficulty', selectedFilters.difficulty);
            if (selectedFilters.company) params.append('company', selectedFilters.company);
            if (selectedFilters.domain) params.append('domain', selectedFilters.domain);
            if (selectedFilters.topics.length>0) params.append('topics', selectedFilters.topics.join(','));

            const response=await axios.get(`${API_URL}/questions?${params.toString()}`);
            setQuestionsList(response.data.questions||[]);
        } catch (error)
        {
            console.error('Failed to load questions:', error);
            alert('Failed to load questions: '+error.message);
        } finally
        {
            setLoading(false);
        }
    };

    const selectQuestion=async (questionId) =>
    {
        try
        {
            const response=await axios.get(`${API_URL}/questions/${questionId}`);
            if (response.data.success)
            {
                onQuestionSelect(response.data.question);
                if (onClose) onClose();
            }
        } catch (error)
        {
            alert('Failed to load question: '+error.message);
        }
    };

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

    return (
        <div className="question-selector-overlay">
            <div className="question-selector">
                <div className="selector-header">
                    <h2>🎯 Select Coding Question</h2>
                    {onClose&&(
                        <button onClick={onClose} className="close-btn">✕</button>
                    )}
                </div>

                {stats&&(
                    <div className="stats-overview">
                        <div className="stat-card">
                            <div className="stat-number">{stats.total}</div>
                            <div className="stat-label">Total Questions</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number" style={{color: '#43e97b'}}>{stats.byDifficulty.easy}</div>
                            <div className="stat-label">Easy</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number" style={{color: '#ffc107'}}>{stats.byDifficulty.medium}</div>
                            <div className="stat-label">Medium</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number" style={{color: '#ff5252'}}>{stats.byDifficulty.hard}</div>
                            <div className="stat-label">Hard</div>
                        </div>
                    </div>
                )}

                <div className="view-mode-toggle">
                    <button
                        className={`mode-btn ${viewMode==='random'? 'active':''}`}
                        onClick={() => setViewMode('random')}
                    >
                        🎲 Random
                    </button>
                    <button
                        className={`mode-btn ${viewMode==='list'? 'active':''}`}
                        onClick={() =>
                        {
                            setViewMode('list');
                            loadQuestionsList();
                        }}
                    >
                        📋 Browse All
                    </button>
                </div>

                <div className="filters-section">
                    <h3>Filters</h3>

                    <div className="filter-group">
                        <label>Difficulty</label>
                        <div className="filter-options">
                            {filters.difficulties.map(diff => (
                                <button
                                    key={diff}
                                    className={`filter-btn ${selectedFilters.difficulty===diff? 'active':''}`}
                                    style={{
                                        borderColor: selectedFilters.difficulty===diff? getDifficultyColor(diff):'transparent'
                                    }}
                                    onClick={() => handleFilterChange('difficulty', selectedFilters.difficulty===diff? '':diff)}
                                >
                                    {diff.charAt(0).toUpperCase()+diff.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="filter-group">
                        <label>Company</label>
                        <select
                            value={selectedFilters.company}
                            onChange={(e) => handleFilterChange('company', e.target.value)}
                            className="filter-select"
                        >
                            <option value="">All Companies</option>
                            {filters.companies.map(company => (
                                <option key={company} value={company}>
                                    {company.charAt(0).toUpperCase()+company.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Domain</label>
                        <select
                            value={selectedFilters.domain}
                            onChange={(e) => handleFilterChange('domain', e.target.value)}
                            className="filter-select"
                        >
                            <option value="">All Domains</option>
                            {filters.domains.map(domain => (
                                <option key={domain} value={domain}>
                                    {domain.split('-').map(w => w.charAt(0).toUpperCase()+w.slice(1)).join(' ')}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Topics ({selectedFilters.topics.length} selected)</label>
                        <div className="topics-grid">
                            {filters.topics.map(topic => (
                                <button
                                    key={topic}
                                    className={`topic-chip ${selectedFilters.topics.includes(topic)? 'selected':''}`}
                                    onClick={() => handleTopicToggle(topic)}
                                >
                                    {topic.split('-').map(w => w.charAt(0).toUpperCase()+w.slice(1)).join(' ')}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="filter-actions">
                        <button onClick={clearFilters} className="clear-btn">
                            Clear All Filters
                        </button>
                    </div>
                </div>

                {viewMode==='random'? (
                    <div className="action-section">
                        <button
                            onClick={getRandomQuestion}
                            disabled={loading}
                            className="action-btn primary"
                        >
                            {loading? '⏳ Loading...':'🎲 Get Random Question'}
                        </button>
                    </div>
                ):(
                    <div className="questions-list">
                        {questionsList.length===0? (
                            <div className="empty-state">
                                {loading? 'Loading questions...':'No questions found'}
                            </div>
                        ):(
                            questionsList.map(q => (
                                <div
                                    key={q.id}
                                    className="question-item"
                                    onClick={() => selectQuestion(q.id)}
                                >
                                    <div className="question-title">
                                        <span
                                            className="difficulty-badge"
                                            style={{backgroundColor: getDifficultyColor(q.difficulty)}}
                                        >
                                            {q.difficulty}
                                        </span>
                                        {q.title}
                                    </div>
                                    <div className="question-meta">
                                        <span className="domain-tag">{q.domain}</span>
                                        {q.topics.slice(0, 3).map(topic => (
                                            <span key={topic} className="topic-tag">{topic}</span>
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default QuestionSelector;
