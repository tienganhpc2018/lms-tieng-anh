import React from 'react';
import CourseIntroBanner from './CourseIntroBanner';
import FeaturedCoursesBox from './FeaturedCoursesBox';
import MemoriesFilmReelBox from './MemoriesFilmReelBox';
import TopStudentsBox from './TopStudentsBox';
import ClassForumBox from './ClassForumBox';
import DashboardGameShelf from '../game-studio/components/DashboardGameShelf';

export default function HomeLandingView({ courses = [], userIsTeacher = false }) {
  const scrollToCourses = () => {
    const el = document.getElementById('box-cac-khoa-hoc');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-12 pb-12 animate-fade-in font-sans">
      {/* KHẨU HIỆU ĐẦU TRANG */}
      <div className="text-center py-2">
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-emerald-800 tracking-wide font-serif italic select-text">
          &ldquo;Học để khẳng định mình.&rdquo;
        </h2>
        <div className="w-24 h-1 bg-gradient-to-r from-emerald-500 to-teal-500 mx-auto mt-2 rounded-full" />
      </div>

      {/* KHO TRÒ CHƠI DẠY HỌC 4.0 (SAU BANNER & KHẨU HIỆU, TRƯỚC GIỚI THIỆU KHÓA HỌC) */}
      <DashboardGameShelf userIsTeacher={userIsTeacher} />

      {/* (1) GIỚI THIỆU CÁC KHÓA HỌC */}
      <CourseIntroBanner onExploreClick={scrollToCourses} hideSlogan />

      {/* (2) CÁC KHÓA HỌC (ENGLISH 9, 8, 7) */}
      <FeaturedCoursesBox
        courses={courses}
        userIsTeacher={userIsTeacher}
      />

      {/* (3) CUỘN PHIM HỒI ỨC (3 BÀI MẪU PHIM 35MM) */}
      <MemoriesFilmReelBox userIsTeacher={userIsTeacher} />

      {/* (4) HỌC VIÊN TIÊU BIỂU (3 HỌC SINH) */}
      <TopStudentsBox userIsTeacher={userIsTeacher} />

      {/* (5) FORUM & THÔNG BÁO LỚP HỌC (3 NỘI DUNG MẪU) */}
      <ClassForumBox />
    </div>
  );
}
