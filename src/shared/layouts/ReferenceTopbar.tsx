import React from 'react';
import './ReferenceTopbar.css';

const ReferenceTopbar: React.FC<{ breadcrumb: string }> = ({ breadcrumb }) => (
  <header className="app-topbar reference-topbar">
    <button className="reference-topbar__menu" type="button" aria-label="收起侧边栏">☰</button>
    <div className="app-topbar__breadcrumb">后台管理 <span>/</span> {breadcrumb}</div>
    <div className="reference-topbar__user">♙&nbsp; Eric Yin <span>⌄</span></div>
  </header>
);

export default ReferenceTopbar;
