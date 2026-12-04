// src/components/Gamification/Leaderboard.jsx
// COMPLETE FUNCTIONAL - With proper department filtering

import React, { useState, useEffect } from 'react';
import { Trophy, Medal, Star, TrendingUp, RefreshCw, Crown, Users, Filter, Search, Info } from 'lucide-react';
import api from '../../api/api';
import toast from 'react-hot-toast';

const Leaderboard = () => {
  const [filteredLeaderboard, setFilteredLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState('all');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [departments, setDepartments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [leaderboardVisible, setLeaderboardVisible] = useState(true);
  const [savingPreference, setSavingPreference] = useState(false);
  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchProfilePreference();
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchLeaderboard, 250);
    return () => clearTimeout(timer);
  }, [filter, semesterFilter, searchTerm]);

  const fetchProfilePreference = async () => {
    try {
      const response = await api.get('/auth/profile/student/');
      setLeaderboardVisible(response.data.leaderboard_visible !== false);
    } catch (error) {
      console.error('Failed to fetch leaderboard privacy preference:', error);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await api.get('/auth/departments/');
      let depts = [];
      if (response.data && response.data.results) {
        depts = response.data.results;
      } else if (Array.isArray(response.data)) {
        depts = response.data;
      }
      setDepartments(depts);
    } catch (error) {
      console.error('Failed to fetch departments:', error);
      setDepartments([]);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      setLoadError('');
      
      // Fetch leaderboard data
      const response = await api.get('/analytics/gamification/leaderboard/', {
        params: {
          department: filter === 'all' ? undefined : filter,
          semester: semesterFilter === 'all' ? undefined : semesterFilter,
          search: searchTerm.trim() || undefined,
        },
      });
      console.log('🏆 Leaderboard data:', response.data);
      
      let data = [];
      if (Array.isArray(response.data)) {
        data = response.data;
      } else if (response.data && response.data.results) {
        data = response.data.results;
      }
      
      setFilteredLeaderboard(data);
      
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
      setFilteredLeaderboard([]);
      setLoadError('Unable to load the leaderboard. Check your connection and try again.');
      toast.error('Failed to load leaderboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getRankIcon = (rank) => {
    if (rank === 1) return <Crown size={32} color="#fbbf24" />;
    if (rank === 2) return <Medal size={28} color="#94a3b8" />;
    if (rank === 3) return <Medal size={28} color="#d97706" />;
    return <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#64748b' }}>{rank}</span>;
  };

  const getRankColor = (rank) => {
    if (rank === 1) {
      return { background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: 'white' };
    }
    if (rank === 2) {
      return { background: 'linear-gradient(135deg, #94a3b8, #64748b)', color: 'white' };
    }
    if (rank === 3) {
      return { background: 'linear-gradient(135deg, #d97706, #b45309)', color: 'white' };
    }
    return { background: '#f8fafc', color: '#64748b' };
  };

  const getLevelBadgeColor = (level) => {
    const colors = {
      'Master': { bg: '#fef3c7', color: '#d97706' },
      'Expert': { bg: '#dbeafe', color: '#1e40af' },
      'Scholar': { bg: '#ede9fe', color: '#7c3aed' },
      'Dedicated': { bg: '#dcfce7', color: '#16a34a' },
      'Active': { bg: '#fce7f3', color: '#db2777' },
      'Beginner': { bg: '#f3f4f6', color: '#6b7280' },
    };
    return colors[level] || colors['Beginner'];
  };

  const handleFilterChange = (e) => {
    const value = e.target.value;
    setFilter(value);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const clearFilters = () => {
    setFilter('all');
    setSemesterFilter('all');
    setSearchTerm('');
  };

  const handleVisibilityChange = async (event) => {
    const visible = event.target.checked;
    try {
      setSavingPreference(true);
      await api.patch('/auth/profile/student/', { leaderboard_visible: visible });
      setLeaderboardVisible(visible);
      toast.success(visible ? 'You are visible on the leaderboard' : 'Your leaderboard profile is hidden');
      fetchLeaderboard();
    } catch (error) {
      console.error('Failed to update leaderboard privacy preference:', error);
      toast.error('Could not update leaderboard privacy');
    } finally {
      setSavingPreference(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '400px',
        flexDirection: 'column',
        gap: '16px',
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          border: '4px solid #e2e8f0',
          borderTopColor: '#f59e0b',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{ color: '#64748b' }}>Loading leaderboard...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px' }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        .spinning { animation: spin 1s linear infinite; }
        .leaderboard-item {
          transition: all 0.3s ease;
          cursor: default;
        }
        .leaderboard-item:hover {
          box-shadow: 0 4px 12px rgba(0,0,0,0.08);
          transform: translateY(-2px);
        }
        .leaderboard-item.top-1 {
          border-left: 4px solid #fbbf24;
        }
        .leaderboard-item.top-2 {
          border-left: 4px solid #94a3b8;
        }
        .leaderboard-item.top-3 {
          border-left: 4px solid #d97706;
        }
        .rank-circle {
          transition: all 0.3s ease;
        }
        .leaderboard-item:hover .rank-circle {
          transform: scale(1.1);
        }
        @media (max-width: 768px) {
          .student-details { display: none; }
          .level-badge { display: none; }
          .stats-grid { grid-template-columns: repeat(3, 1fr) !important; }
          .filter-bar { flex-direction: column !important; }
          .filter-bar > * { width: 100% !important; }
        }
      `}</style>

      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
        color: 'white',
        padding: '28px 32px',
        borderRadius: '16px',
        marginBottom: '24px',
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Trophy size={32} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '28px', fontWeight: 700 }}>
                Student Leaderboard
              </h1>
              <p style={{ margin: '4px 0 0 0', opacity: 0.9, fontSize: '15px' }}>
                Top performers in DEMS
                {filter !== 'all' && (
                  <span style={{ marginLeft: '8px', background: 'rgba(255,255,255,0.2)', padding: '2px 12px', borderRadius: '12px' }}>
                    {filter}
                  </span>
                )}
                {semesterFilter !== 'all' && (
                  <span style={{ marginLeft: '8px', background: 'rgba(255,255,255,0.2)', padding: '2px 12px', borderRadius: '12px' }}>
                    Semester {semesterFilter}
                  </span>
                )}
                {searchTerm && (
                  <span style={{ marginLeft: '8px', background: 'rgba(255,255,255,0.2)', padding: '2px 12px', borderRadius: '12px' }}>
                    🔍 {searchTerm}
                  </span>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={fetchLeaderboard}
            disabled={refreshing}
            style={{
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '10px',
              cursor: refreshing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'white',
              fontSize: '14px',
              fontWeight: 500,
              opacity: refreshing ? 0.6 : 1,
              backdropFilter: 'blur(4px)',
              transition: 'all 0.3s ease',
            }}
            onMouseEnter={(e) => {
              if (!refreshing) {
                e.currentTarget.style.background = 'rgba(255,255,255,0.3)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
            }}
          >
            <RefreshCw size={18} className={refreshing ? 'spinning' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <details style={{
        marginBottom: '24px',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        background: 'white',
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        overflow: 'hidden',
      }}>
        <summary style={{
          display: 'flex',
          alignItems: 'center',
          gap: '9px',
          padding: '15px 18px',
          color: '#334155',
          fontWeight: 600,
          cursor: 'pointer',
          listStyle: 'none',
        }}>
          <Info size={18} color="#2563eb" />
          How are leaderboard points calculated?
        </summary>
        <div style={{
          padding: '0 18px 18px',
          borderTop: '1px solid #e2e8f0',
          color: '#475569',
          fontSize: '14px',
        }}>
          <ul style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '8px 24px',
            paddingLeft: '20px',
            margin: '16px 0 12px',
          }}>
            <li>Course enrollment: <strong>+50</strong></li>
            <li>Course completion: <strong>+200</strong></li>
            <li>Passed exam: <strong>+100</strong></li>
            <li>Exam score of 80% or higher: <strong>+150 extra</strong></li>
            <li>Perfect exam score (100%): <strong>+500 extra</strong></li>
            <li>Assignment submitted: <strong>+30</strong></li>
            <li>Assignment score of 80% or higher: <strong>+80 extra</strong></li>
            <li>Daily login: <strong>+20 once per day</strong></li>
          </ul>
          <p style={{ margin: 0, lineHeight: 1.6 }}>
            Rewards can stack: a passed perfect exam earns <strong>+750</strong>, and an assignment
            submitted with at least 80% earns <strong>+110</strong>. Each activity is counted once;
            existing eligible course, exam, and assignment records are included.
          </p>
        </div>
      </details>

      {/* Stats Cards */}
      <div className="stats-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '16px',
        marginBottom: '24px',
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center',
          boxShadow: '0 1px 3px 0 rgba(0,0,0,0.1)',
          borderLeft: '4px solid #3b82f6',
          transition: 'all 0.3s ease',
        }}
        onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'}
        onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0,0,0,0.1)'}>
          <Users size={24} color="#3b82f6" style={{ margin: '0 auto 4px' }} />
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#0f172a' }}>
            {filteredLeaderboard.length}
          </div>
          <div style={{ fontSize: '13px', color: '#64748b' }}>
            {filter !== 'all' ? `Top students in ${filter}` : 'Top students shown'}
          </div>
        </div>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center',
          boxShadow: '0 1px 3px 0 rgba(0,0,0,0.1)',
          borderLeft: '4px solid #f59e0b',
          transition: 'all 0.3s ease',
        }}
        onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'}
        onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0,0,0,0.1)'}>
          <Star size={24} color="#f59e0b" style={{ margin: '0 auto 4px' }} />
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#0f172a' }}>
            {filteredLeaderboard.reduce((sum, s) => sum + (s.points || 0), 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '13px', color: '#64748b' }}>Total Points</div>
        </div>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '20px',
          textAlign: 'center',
          boxShadow: '0 1px 3px 0 rgba(0,0,0,0.1)',
          borderLeft: '4px solid #22c55e',
          transition: 'all 0.3s ease',
        }}
        onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'}
        onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0,0,0,0.1)'}>
          <TrendingUp size={24} color="#22c55e" style={{ margin: '0 auto 4px' }} />
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#0f172a' }}>
            {filteredLeaderboard.length > 0 ? filteredLeaderboard[0]?.points || 0 : 0}
          </div>
          <div style={{ fontSize: '13px', color: '#64748b' }}>Top Score</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar" style={{
        display: 'flex',
        gap: '12px',
        marginBottom: '20px',
        flexWrap: 'wrap',
        alignItems: 'center',
        background: 'white',
        padding: '12px 16px',
        borderRadius: '12px',
        boxShadow: '0 1px 3px 0 rgba(0,0,0,0.1)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Filter size={18} color="#64748b" />
          <span style={{ fontSize: '14px', color: '#64748b', fontWeight: 500 }}>Department:</span>
        </div>
        <select
          value={filter}
          onChange={handleFilterChange}
          style={{
            padding: '8px 14px',
            border: '2px solid #e2e8f0',
            borderRadius: '8px',
            fontSize: '14px',
            background: 'white',
            cursor: 'pointer',
            minWidth: '180px',
            transition: 'all 0.3s ease',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = '#f59e0b';
            e.currentTarget.style.boxShadow = '0 0 0 3px rgba(245,158,11,0.1)';
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = '#e2e8f0';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          <option value="all">🏛️ All Departments</option>
          {departments.map((dept) => (
            <option key={dept.id} value={dept.name}>
              {dept.name}
            </option>
          ))}
        </select>

        <select
          value={semesterFilter}
          aria-label="Filter by semester"
          onChange={(event) => setSemesterFilter(event.target.value)}
          style={{
            padding: '8px 14px',
            border: '2px solid #e2e8f0',
            borderRadius: '8px',
            fontSize: '14px',
            background: 'white',
            cursor: 'pointer',
            minWidth: '150px',
          }}
        >
          <option value="all">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => (
            <option key={semester} value={semester}>Semester {semester}</option>
          ))}
        </select>

        <div style={{ flex: 1, minWidth: '150px', position: 'relative' }}>
          <Search size={18} style={{
            position: 'absolute',
            left: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: '#94a3b8',
          }} />
          <input
            type="text"
            placeholder="Search students..."
            value={searchTerm}
            onChange={handleSearchChange}
            style={{
              width: '100%',
              padding: '8px 12px 8px 40px',
              border: '2px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '14px',
              transition: 'all 0.3s ease',
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = '#f59e0b';
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(245,158,11,0.1)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = '#e2e8f0';
              e.currentTarget.style.boxShadow = 'none';
            }}
          />
        </div>

        {(filter !== 'all' || semesterFilter !== 'all' || searchTerm) && (
          <button
            onClick={clearFilters}
            style={{
              padding: '8px 16px',
              background: '#f1f5f9',
              border: 'none',
              borderRadius: '8px',
              color: '#475569',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 500,
              transition: 'all 0.3s ease',
              whiteSpace: 'nowrap',
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = '#e2e8f0'}
            onMouseLeave={(e) => e.currentTarget.style.background = '#f1f5f9'}
          >
            ✕ Clear Filters
          </button>
        )}

        <div style={{ marginLeft: 'auto', fontSize: '13px', color: '#94a3b8' }}>
          {filteredLeaderboard.length} student{filteredLeaderboard.length !== 1 ? 's' : ''}
        </div>
      </div>

      <label style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '12px 16px',
        marginBottom: '20px',
        background: 'white',
        borderRadius: '12px',
        color: '#475569',
        fontSize: '14px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
      }}>
        <input
          type="checkbox"
          checked={leaderboardVisible}
          disabled={savingPreference}
          onChange={handleVisibilityChange}
        />
        Show my name and points on the student leaderboard
        {savingPreference && <span style={{ color: '#94a3b8' }}>Saving...</span>}
      </label>

      {/* Leaderboard List */}
      {filteredLeaderboard.length === 0 ? (
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '60px 20px',
          textAlign: 'center',
          boxShadow: '0 1px 3px 0 rgba(0,0,0,0.1)',
        }}>
          <Trophy size={64} color="#94a3b8" style={{ margin: '0 auto 16px', opacity: 0.3 }} />
          <h3 style={{ color: '#0f172a', fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
            {loadError ? 'Leaderboard unavailable' : 'No students found'}
          </h3>
          <p style={{ color: '#64748b', fontSize: '14px' }}>
            {loadError || (filter !== 'all' || semesterFilter !== 'all'
              ? 'No students match the selected department and semester.'
              : 'No students on the leaderboard yet.')}
          </p>
          {loadError ? (
            <button
              onClick={fetchLeaderboard}
              disabled={refreshing}
              style={{
                marginTop: '16px',
                padding: '8px 24px',
                background: '#f59e0b',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: refreshing ? 'wait' : 'pointer',
                fontSize: '14px',
                fontWeight: 500,
              }}
            >
              {refreshing ? 'Retrying...' : 'Retry'}
            </button>
          ) : (filter !== 'all' || semesterFilter !== 'all' || searchTerm) && (
            <button
              onClick={clearFilters}
              style={{
                marginTop: '16px',
                padding: '8px 24px',
                background: '#f59e0b',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 500,
                transition: 'all 0.3s ease',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#d97706'}
              onMouseLeave={(e) => e.currentTarget.style.background = '#f59e0b'}
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div>
          {filteredLeaderboard.map((student) => {
            const rankStyle = getRankColor(student.rank);
            const levelStyle = getLevelBadgeColor(student.level);
            const isTop3 = student.rank <= 3;
            
            return (
              <div
                key={student.student_id || student.id || Math.random()}
                className={`leaderboard-item ${isTop3 ? `top-${student.rank}` : ''}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '16px 20px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  marginBottom: '10px',
                  background: isTop3 ? '#fffbeb' : 'white',
                  borderLeft: isTop3 ? `4px solid ${student.rank === 1 ? '#fbbf24' : student.rank === 2 ? '#94a3b8' : '#d97706'}` : '1px solid #e2e8f0',
                }}
              >
                {/* Rank Circle */}
                <div
                  className="rank-circle"
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginRight: '16px',
                    background: rankStyle.background,
                    color: rankStyle.color,
                    fontSize: '16px',
                    fontWeight: 'bold',
                  }}
                >
                  {getRankIcon(student.rank)}
                </div>

                {/* Student Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}>
                    <span style={{
                      fontWeight: 600,
                      color: '#0f172a',
                      fontSize: '16px',
                    }}>
                      {student.name || 'Unknown Student'}
                    </span>
                    <span className="level-badge" style={{
                      padding: '2px 10px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: 600,
                      background: levelStyle.bg,
                      color: levelStyle.color,
                    }}>
                      {student.level || 'Beginner'}
                    </span>
                    {student.cgpa && (
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        background: '#f1f5f9',
                        color: '#475569',
                      }}>
                        CGPA: {student.cgpa.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <div className="student-details" style={{
                    color: '#64748b',
                    fontSize: '13px',
                    marginTop: '2px',
                  }}>
                    {student.student_number} • {student.department || 'No Department'}
                  </div>
                </div>

                {/* Points */}
                <div style={{
                  marginLeft: 'auto',
                  textAlign: 'right',
                  flexShrink: 0,
                }}>
                  <div style={{
                    fontSize: '22px',
                    fontWeight: 'bold',
                    color: '#f59e0b',
                  }}>
                    {student.points ? student.points.toLocaleString() : 0}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Points</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer */}
      <div style={{
        marginTop: '20px',
        padding: '12px 16px',
        background: '#f8fafc',
        borderRadius: '8px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '13px',
        color: '#64748b',
        flexWrap: 'wrap',
        gap: '8px',
      }}>
        <span>
          Showing up to {filteredLeaderboard.length} students. Search to find other students.
          {filter !== 'all' && ` in ${filter}`}
        </span>
        <span>
          🏆 Top 3: {filteredLeaderboard.slice(0, 3).map(s => s.name).join(', ')}
        </span>
      </div>
    </div>
  );
};

export default Leaderboard;