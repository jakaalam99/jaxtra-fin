import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { goalService } from '../services/goalService';
import { Plus, Target, Calendar, ChevronRight, Edit } from 'lucide-react';
import GoalModal from '../components/GoalModal';
import AllocationModal from '../components/AllocationModal';
import BorderGlow from '../components/BorderGlow';
import styles from './Goals.module.css';

const Goals = () => {
  const { user } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [isAllocModalOpen, setIsAllocModalOpen] = useState(false);

  useEffect(() => {
    if (user) fetchGoals();
  }, [user]);

  const fetchGoals = async () => {
    try {
      setLoading(true);
      const data = await goalService.getGoals(user.id);
      setGoals(data);
    } catch (error) {
      console.error('Error fetching goals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (goalData) => {
    try {
      if (goalData.id) {
        await goalService.updateGoal(goalData.id, goalData);
      } else {
        await goalService.addGoal(goalData);
      }
      fetchGoals();
    } catch (error) {
      console.error('Error saving goal:', error);
      throw error;
    }
  };

  const handleDelete = async (id) => {
    try {
      await goalService.deleteGoal(id);
      fetchGoals();
    } catch (error) {
      console.error('Error deleting goal:', error);
      throw error;
    }
  };

  const viewAllocations = (goal) => {
    setSelectedGoal(goal);
    setIsAllocModalOpen(true);
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(val || 0).replace('Rp', 'Rp\u00A0');
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1>Target Menabung</h1>
          <p>Capai impian finansial Anda selangkah demi selangkah</p>
        </div>
        <button 
          className="btn-primary"
          onClick={() => {
            setEditingGoal(null);
            setIsModalOpen(true);
          }}
        >
          <Plus size={20} /> Tambah Target
        </button>
      </header>

      <div className={styles.goalsGrid}>
        {goals.map(goal => {
          const currentAmount = Number(goal.current_amount || 0);
          const targetAmount = Number(goal.target_amount || 1);
          const progress = (currentAmount / targetAmount) * 100;
          return (
            <BorderGlow 
              key={goal.id} 
              backgroundColor="#0B0F2A" 
              borderRadius={28} 
              glowColor={progress >= 100 ? "160 84 39" : "199 89 60"} 
              glowIntensity={0.5}
            >
              <div className={styles.goalCard}>
                <div className={styles.goalHeader}>
                  <div className={styles.goalIcon}><Target size={24} /></div>
                  <div className={styles.goalMeta}>
                    <div className={styles.goalTitleRow}>
                      <h3>{goal.name}</h3>
                      <button 
                        className={styles.editBtn}
                        onClick={() => {
                          setEditingGoal(goal);
                          setIsModalOpen(true);
                        }}
                      >
                        <Edit size={16} />
                      </button>
                    </div>
                    <span>{goal.deadline ? `Target: ${new Date(goal.deadline).toLocaleDateString('id-ID')}` : 'Tanpa deadline'}</span>
                  </div>
                </div>
                
                <div className={styles.progressSection}>
                  <div className={styles.progressLabels}>
                    <span>{formatCurrency(goal.current_amount)}</span>
                    <span>{formatCurrency(goal.target_amount)}</span>
                  </div>
                  <div className={styles.progressBar}>
                    <div 
                      className={styles.progressFill} 
                      style={{ width: `${Math.min(progress, 100)}%`, background: progress >= 100 ? 'var(--success)' : 'var(--income)' }} 
                    />
                  </div>
                  <div className={styles.progressPercent}>{Math.round(progress)}% Tercapai</div>
                </div>

                <div className={styles.actionArea}>
                  <button 
                    className={styles.viewAllocations}
                    onClick={() => viewAllocations(goal)}
                  >
                    Lihat Detail Alokasi <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </BorderGlow>
          );
        })}
        {goals.length === 0 && !loading && (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}><Target size={48} /></div>
            <h3>Mulai menabung untuk impian Anda</h3>
            <p>Klik tombol di atas untuk membuat target tabungan pertama.</p>
          </div>
        )}
      </div>

      <GoalModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
        editingGoal={editingGoal}
        userId={user?.id}
      />

      <AllocationModal 
        isOpen={isAllocModalOpen}
        onClose={() => {
          setIsAllocModalOpen(false);
          fetchGoals(); // Refresh to get updated current_amount
        }}
        goal={selectedGoal}
        userId={user?.id}
      />
    </div>
  );
};

export default Goals;
