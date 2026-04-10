import React, { useState, useEffect } from 'react';
import { Search, ChevronLeft, ChevronRight, Settings, Info, Utensils, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_KEY = 'b337fff3f7a344579f45e8a21409f58f';
const ALLERGY_DATA = [
  { id: 1, name: '난류' }, { id: 2, name: '우유' }, { id: 3, name: '메밀' },
  { id: 4, name: '땅콩' }, { id: 5, name: '대두' }, { id: 6, name: '밀' },
  { id: 7, name: '고등어' }, { id: 8, name: '게' }, { id: 9, name: '새우' },
  { id: 10, name: '돼지고기' }, { id: 11, name: '복숭아' }, { id: 12, name: '토마토' },
  { id: 13, name: '아황산염' }, { id: 14, name: '호두' }, { id: 15, name: '닭고기' },
  { id: 16, name: '쇠고기' }, { id: 17, name: '오징어' }, { id: 18, name: '조개류' },
  { id: 19, name: '잣' }
];

function App() {
  const [activeTab, setActiveTab] = useState('meal');
  const [schoolSearch, setSchoolSearch] = useState('');
  const [schools, setSchools] = useState([]);
  const [selectedSchool, setSelectedSchool] = useState(() => {
    const saved = localStorage.getItem('selectedSchool');
    return saved ? JSON.parse(saved) : null;
  });
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [mealData, setMealData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [userAllergens, setUserAllergens] = useState(() => {
    const saved = localStorage.getItem('userAllergens');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('selectedSchool', JSON.stringify(selectedSchool));
  }, [selectedSchool]);

  useEffect(() => {
    localStorage.setItem('userAllergens', JSON.stringify(userAllergens));
  }, [userAllergens]);

  useEffect(() => {
    if (selectedSchool) {
      fetchMeal(selectedSchool, selectedDate);
    }
  }, [selectedSchool, selectedDate]);

  const searchSchools = async () => {
    if (!schoolSearch) return;
    setLoading(true);
    try {
      const resp = await fetch(`https://open.neis.go.kr/hub/schoolInfo?KEY=${API_KEY}&Type=json&pIndex=1&pSize=10&SCHUL_NM=${encodeURIComponent(schoolSearch)}`);
      const data = await resp.json();
      if (data.schoolInfo) {
        setSchools(data.schoolInfo[1].row);
      } else {
        setSchools([]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMeal = async (school, date) => {
    setLoading(true);
    const ymd = date.toISOString().split('T')[0].replace(/-/g, '');
    try {
      const resp = await fetch(`https://open.neis.go.kr/hub/mealServiceDietInfo?KEY=${API_KEY}&Type=json&pIndex=1&pSize=10&ATPT_OFCDC_SC_CODE=${school.ATPT_OFCDC_SC_CODE}&SD_SCHUL_CODE=${school.SD_SCHUL_CODE}&MLSV_YMD=${ymd}`);
      const data = await resp.json();
      if (data.mealServiceDietInfo) {
        setMealData(data.mealServiceDietInfo[1].row[0]);
      } else {
        setMealData(null);
      }
    } catch (e) {
      console.error(e);
      setMealData(null);
    } finally {
      setLoading(false);
    }
  };

  const toggleAllergen = (id) => {
    setUserAllergens(prev => 
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  const parseMeal = (str) => {
    if (!str) return [];
    // Split by <br/> or \n
    const items = str.split(/<br\/>|\\n/).filter(x => x.trim().length > 0);
    return items.map(item => {
      const match = item.match(/(.+?)\s*\(([\d.]+)\*\)/) || item.match(/(.+?)\s*\(([\d.]+)\)/);
      if (match) {
        const name = match[1].trim();
        const allergens = match[2].split('.').filter(x => x).map(Number);
        return { name, allergens };
      }
      return { name: item.trim(), allergens: [] };
    });
  };

  const hasAllergy = (itemAllergens) => {
    return itemAllergens.some(a => userAllergens.includes(a));
  };

  const changeDate = (days) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + days);
    setSelectedDate(next);
  };

  return (
    <div className="app">
      <h1>아이스급식 🍱</h1>
      
      <div className="tabs">
        <button 
          className={`tab ${activeTab === 'meal' ? 'active' : ''}`}
          onClick={() => setActiveTab('meal')}
        >
          <Utensils size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />
          오늘의 급식
        </button>
        <button 
          className={`tab ${activeTab === 'allergy' ? 'active' : ''}`}
          onClick={() => setActiveTab('allergy')}
        >
          <Settings size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />
          알러지 설정
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'meal' ? (
          <motion.div 
            key="meal"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="glass-card"
          >
            {!selectedSchool ? (
              <div className="search-section">
                <p style={{ textAlign: 'center', marginBottom: 16, color: '#887766' }}>먼저 학교를 검색해주세요!</p>
                <div className="input-group">
                  <Search size={20} />
                  <input 
                    type="text" 
                    placeholder="학교 이름을 입력하세요" 
                    value={schoolSearch}
                    onChange={(e) => setSchoolSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && searchSchools()}
                  />
                </div>
                <button className="btn" onClick={searchSchools}>학교 찾기</button>
                
                <div style={{ marginTop: 20 }}>
                  {loading && <div className="loading-spinner"><div></div></div>}
                  {schools.map(school => (
                    <div 
                      key={school.SD_SCHUL_CODE} 
                      className="list-item"
                      onClick={() => setSelectedSchool(school)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{school.SCHUL_NM}</div>
                        <div style={{ fontSize: 13, color: '#887766' }}>{school.ORG_RDNMA}</div>
                      </div>
                      <ChevronRight size={18} color="#FF8C00" />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <div>
                    <h2 style={{ fontSize: 18, fontWeight: 700 }}>{selectedSchool.SCHUL_NM}</h2>
                    <p style={{ fontSize: 13, color: '#887766', cursor: 'pointer' }} onClick={() => setSelectedSchool(null)}>교체하기 ↺</p>
                  </div>
                </div>

                <div className="date-selector">
                  <button className="date-btn" onClick={() => changeDate(-1)}><ChevronLeft /></button>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontWeight: 800, fontSize: 18 }}>
                      {selectedDate.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', weekday: 'short' })}
                    </div>
                  </div>
                  <button className="date-btn" onClick={() => changeDate(1)}><ChevronRight /></button>
                </div>

                <div className="meal-container">
                  {loading ? (
                    <div className="loading-spinner"><div></div></div>
                  ) : mealData ? (
                    <div>
                      <div style={{ marginBottom: 16 }}>
                        <span style={{ background: 'rgba(255, 140, 0, 0.1)', color: '#FF8C00', padding: '4px 10px', borderRadius: '20px', fontSize: 12, fontWeight: 700 }}>
                          {mealData.MMEAL_SC_NM}
                        </span>
                        <span style={{ float: 'right', fontSize: 12, color: '#887766' }}>{mealData.CAL_INFO}</span>
                      </div>
                      {parseMeal(mealData.DDISH_NM).map((item, idx) => (
                        <motion.div 
                          key={idx}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="list-item"
                        >
                          <span className={hasAllergy(item.allergens) ? 'highlight-red' : ''}>
                            {item.name}
                          </span>
                          {hasAllergy(item.allergens) && (
                            <AlertTriangle size={16} color="#FF4444" />
                          )}
                        </motion.div>
                      ))}
                      <div style={{ marginTop: 20, padding: 12, background: '#FFF5E6', borderRadius: 12, fontSize: 12, color: '#887766' }}>
                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
                          <Info size={14} style={{ marginRight: 6 }} />
                          <span style={{ fontWeight: 700 }}>알러지 정보</span>
                        </div>
                        {mealData.NTR_INFO.split('<br/>').join(', ')}
                      </div>
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '40px 0', color: '#887766' }}>
                       급식 정보가 없습니다. 🍱
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div 
            key="allergy"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="glass-card"
          >
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>🚨 알러지 유발 식품 선택</h2>
            <p style={{ fontSize: 14, color: '#887766', marginBottom: 20 }}>
              알레르기가 있는 식품을 선택해주세요. 급식 메뉴에 해당 식품이 포함되어 있으면 빨간색으로 표시됩니다.
            </p>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {ALLERGY_DATA.map(item => (
                <div 
                  key={item.id}
                  className={`allergy-item ${userAllergens.includes(item.id) ? 'selected' : ''}`}
                  onClick={() => toggleAllergen(item.id)}
                >
                  {item.name}
                </div>
              ))}
            </div>

            <div style={{ marginTop: 30, padding: 16, borderTop: '1px solid #eee' }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>현재 선택된 알러지:</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {userAllergens.length === 0 ? (
                  <span style={{ color: '#ccc', fontSize: 14 }}>선택된 항목이 없습니다.</span>
                ) : (
                  userAllergens.map(id => (
                    <span key={id} style={{ color: '#FF8C00', fontSize: 14, fontWeight: 600 }}>
                      #{ALLERGY_DATA.find(a => a.id === id).name}
                    </span>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
