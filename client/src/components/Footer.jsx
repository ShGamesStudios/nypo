import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldCheck size={17} color="#0D9488" />
          <span>
            <strong>FINDIT</strong> · Smart Lost &amp; Found for Schools, Colleges &amp; Residential Colonies. Private contact details are never shared publicly.
          </span>
        </div>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <Link to="/browse">Browse</Link>
          <Link to="/report-lost">Report Lost</Link>
          <Link to="/report-found">Report Found</Link>
          <Link to="/returned">Returned</Link>
        </div>
      </div>
    </footer>
  );
}
