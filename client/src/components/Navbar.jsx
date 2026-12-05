import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  PlusCircle,
  PackageCheck,
  MessageSquare,
  FolderKanban,
  Menu,
  X,
  LogOut,
  LogIn
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function FindItLogo() {
  return (
    <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="url(#finditGrad)" />
      <circle cx="16.5" cy="16.5" r="6.5" stroke="#ffffff" strokeWidth="2.6" />
      <path d="M21.5 21.5L26.5 26.5" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="16.5" cy="16.5" r="2.2" fill="#5EEAD4" />
      <defs>
        <linearGradient id="finditGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4F46E5" />
          <stop offset="1" stopColor="#0D9488" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function Navbar() {
  const { user, pendingClaimsCount, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navClass = ({ isActive }) => `nav-link ${isActive ? 'active' : ''}`;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand-link" onClick={() => setMobileOpen(false)}>
          <FindItLogo />
          <span>FINDIT</span>
          <span className="brand-sub">Campus &amp; Colony</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/browse" className={navClass}>
            <Search size={16} />
            Browse
          </NavLink>
          <NavLink to="/report-lost" className={navClass}>
            <PlusCircle size={16} />
            Report Lost
          </NavLink>
          <NavLink to="/report-found" className={navClass}>
            <PlusCircle size={16} />
            Report Found
          </NavLink>
          <NavLink to="/returned" className={navClass}>
            <PackageCheck size={16} />
            Returned
          </NavLink>
          {user && (
            <>
              <NavLink to="/my-listings" className={navClass}>
                <FolderKanban size={16} />
                My Listings
              </NavLink>
              <NavLink to="/messages" className={navClass}>
                <MessageSquare size={16} />
                Messages
                {pendingClaimsCount > 0 && (
                  <span className="nav-badge" title={`${pendingClaimsCount} pending request(s)`}>
                    {pendingClaimsCount}
                  </span>
                )}
              </NavLink>
            </>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <div className="user-pill" title={`${user.displayName} · ${user.community}`}>
                <span className="user-avatar">
                  {user.displayName.slice(0, 1).toUpperCase()}
                </span>
                <span>{user.displayName.split(' ')[0]}</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
                title="Sign out"
              >
                <LogOut size={15} />
                <span className="hide-xs">Sign Out</span>
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn btn-primary btn-sm">
              <LogIn size={15} />
              Sign In
            </Link>
          )}

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer">
          <NavLink to="/browse" className={navClass} onClick={() => setMobileOpen(false)}>
            <Search size={16} /> Browse All Items
          </NavLink>
          <NavLink to="/report-lost" className={navClass} onClick={() => setMobileOpen(false)}>
            <PlusCircle size={16} /> Report Lost Item
          </NavLink>
          <NavLink to="/report-found" className={navClass} onClick={() => setMobileOpen(false)}>
            <PlusCircle size={16} /> Report Found Item
          </NavLink>
          <NavLink to="/returned" className={navClass} onClick={() => setMobileOpen(false)}>
            <PackageCheck size={16} /> Returned Items
          </NavLink>
          {user ? (
            <>
              <NavLink to="/my-listings" className={navClass} onClick={() => setMobileOpen(false)}>
                <FolderKanban size={16} /> My Listings
              </NavLink>
              <NavLink to="/messages" className={navClass} onClick={() => setMobileOpen(false)}>
                <MessageSquare size={16} /> Messages / Requests
                {pendingClaimsCount > 0 && <span className="nav-badge">{pendingClaimsCount}</span>}
              </NavLink>
            </>
          ) : (
            <NavLink to="/auth" className={navClass} onClick={() => setMobileOpen(false)}>
              <LogIn size={16} /> Sign In / Sign Up
            </NavLink>
          )}
        </div>
      )}
    </header>
  );
}
