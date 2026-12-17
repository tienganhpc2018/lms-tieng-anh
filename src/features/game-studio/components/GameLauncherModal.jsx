import React, { Suspense, lazy, useState, useEffect } from 'react';
import {
  loadClasses,
  loadSelectedClassId,
  saveSelectedClassId,
  loadStudents,
  saveStudents,
} from '../../behavior/behaviorStorage';

// Lazy Loading các module trò chơi nội bộ để giữ trang chủ & Game Studio siêu nhẹ!
const ArmyMarchModal = lazy(() => import('../../behavior/modals/ArmyMarchModal'));
const BeeRaceModal = lazy(() => import('../../behavior/modals/BeeRaceModal'));
const MarbleRaceModal = lazy(() => import('../../behavior/modals/MarbleRaceModal'));
const TetHaiHoaModal = lazy(() => import('../../behavior/modals/TetHaiHoaModal'));
const BlindPouchModal = lazy(() => import('../../behavior/modals/BlindPouchModal'));
const SuspenseCallModal = lazy(() => import('../../behavior/modals/SuspenseCallModal'));

// Tái sử dụng 100% danh sách học sinh & cơ chế thưởng sao gốc của Sổ Nề Nếp (KHÔNG tạo DB trùng lặp!)
export default function GameLauncherModal({ modalKey, onClose }) {
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [students, setStudents] = useState([]);

  useEffect(() => {
    if (!modalKey) return;
    const loadedClasses = loadClasses();
    setClasses(loadedClasses);
    const savedId = loadSelectedClassId();
    const targetId =
      savedId && loadedClasses.some((c) => c.id === savedId)
        ? savedId
        : loadedClasses[0]?.id || null;
    setSelectedClassId(targetId);
    setStudents(targetId ? loadStudents(targetId) : []);
  }, [modalKey]);

  if (!modalKey) return null;

  const handleSelectClass = (cid) => {
    setSelectedClassId(cid);
    saveSelectedClassId(cid);
    setStudents(loadStudents(cid));
  };

  const handleAwardStudent = (studentId, points = 1) => {
    if (!selectedClassId) return;
    const updated = students.map((s) =>
      s.id === studentId
        ? { ...s, plus_points: (s.plus_points || 0) + points, called_at: Date.now() }
        : s
    );
    setStudents(updated);
    saveStudents(selectedClassId, updated);
  };

  const handleMarkCalled = (studentId) => {
    if (!selectedClassId) return;
    const updated = students.map((s) =>
      s.id === studentId ? { ...s, called_at: Date.now() } : s
    );
    setStudents(updated);
    saveStudents(selectedClassId, updated);
  };

  return (
    <Suspense
      fallback={
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center">
          <div className="bg-white rounded-2xl px-6 py-4 shadow-xl flex items-center space-x-3 text-sm font-black text-emerald-900">
            <div className="w-5 h-5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            <span>Đang nạp sân khấu trò chơi...</span>
          </div>
        </div>
      }
    >
      {modalKey === 'army-march' && (
        <ArmyMarchModal
          isOpen={true}
          onClose={onClose}
          classes={classes}
          currentClassId={selectedClassId}
          students={students}
          onSelectClass={handleSelectClass}
          onAwardStudent={handleAwardStudent}
          onMarkCalled={handleMarkCalled}
        />
      )}
      {modalKey === 'duck-race' && (
        <BeeRaceModal
          isOpen={true}
          onClose={onClose}
          students={students}
          onAwardStudent={handleAwardStudent}
        />
      )}
      {modalKey === 'marble-race' && (
        <MarbleRaceModal
          isOpen={true}
          onClose={onClose}
          classes={classes}
          currentClassId={selectedClassId}
          students={students}
          onSelectClass={handleSelectClass}
        />
      )}
      {modalKey === 'tet-hai-hoa' && (
        <TetHaiHoaModal
          isOpen={true}
          onClose={onClose}
          students={students}
          onAwardStudent={handleAwardStudent}
        />
      )}
      {modalKey === 'blind-pouch' && (
        <BlindPouchModal
          isOpen={true}
          onClose={onClose}
          students={students}
          onAwardStudent={handleAwardStudent}
        />
      )}
      {modalKey === 'suspense-call' && (
        <SuspenseCallModal
          isOpen={true}
          onClose={onClose}
          mode="single"
          students={students}
          onMarkCalled={handleMarkCalled}
          onAwardStudent={handleAwardStudent}
        />
      )}
    </Suspense>
  );
}
