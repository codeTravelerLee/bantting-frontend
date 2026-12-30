import { Outlet } from 'react-router'
import { BottomNav } from './BottomNav'

/** 하단 탭바가 있는 화면(홈, 마이)의 공통 레이아웃 */
export function TabLayout() {
  return (
    <>
      <div className="pb-24">
        <Outlet />
      </div>
      <BottomNav />
    </>
  )
}
