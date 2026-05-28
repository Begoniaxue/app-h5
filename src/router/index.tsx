import React from 'react';
import { HashRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { TabBar } from '../components/TabBar';
import { HomePage } from '../pages/HomePage';
import { AddTransactionPage } from '../pages/AddTransactionPage';
import { TransactionListPage } from '../pages/TransactionListPage';
import { TransactionDetailPage } from '../pages/TransactionDetailPage';
import { FilterPage } from '../pages/FilterPage';
import { StatsPage } from '../pages/StatsPage';
import { SettingsPage } from '../pages/SettingsPage';
import { BudgetPage } from '../pages/BudgetPage';
import { BackupPage } from '../pages/BackupPage';
import { CalendarPage } from '../pages/CalendarPage';
import { CategoryManagerPage } from '../pages/CategoryManagerPage';
import { TemplateManagerPage } from '../pages/TemplateManagerPage';

const TabBarWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const hideTabBarPaths = ['/add', '/edit', '/transaction', '/filter', '/budget', '/backup', '/categories', '/calendar', '/templates'];
  const shouldHideTabBar = hideTabBarPaths.some((path) => location.pathname.startsWith(path));

  return (
    <>
      {children}
      {!shouldHideTabBar && <TabBar />}
    </>
  );
};

export const AppRouter: React.FC = () => {
  return (
    <Router>
      <TabBarWrapper>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/add" element={<AddTransactionPage />} />
          <Route path="/edit/:id" element={<AddTransactionPage />} />
          <Route path="/list" element={<TransactionListPage />} />
          <Route path="/transaction/:id" element={<TransactionDetailPage />} />
          <Route path="/filter" element={<FilterPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/budget" element={<BudgetPage />} />
          <Route path="/backup" element={<BackupPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/categories" element={<CategoryManagerPage />} />
          <Route path="/templates" element={<TemplateManagerPage />} />
        </Routes>
      </TabBarWrapper>
    </Router>
  );
};
