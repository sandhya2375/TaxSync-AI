import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  Upload, Send, FileSpreadsheet, ShieldCheck, Database, History,
  CheckCircle2, ArrowRight, Cpu, Lock, Building2, BarChart3,
  Globe, ChevronDown, Download, PhoneCall, Mail, MapPin, FileCheck2, Users, LogOut, Check
} from 'lucide-react';

function calculateSimilarity(s1, s2) {
  const clean1 = String(s1 || '').replace(/[^A-Z0-9]/gi, '').toUpperCase().replace(/^0+(?!$)/, '');
  const clean2 = String(s2 || '').replace(/[^A-Z0-9]/gi, '').toUpperCase().replace(/^0+(?!$)/, '');
  if (!clean1 && !clean2) return 100;
  if (!clean1 || !clean2) return 0;

  const dp = Array.from({ length: clean1.length + 1 }, () => Array(clean2.length + 1).fill(0));
  for (let i = 0; i <= clean1.length; i++) dp[i][0] = i;
  for (let j = 0; j <= clean2.length; j++) dp[0][j] = j;

  for (let i = 1; i <= clean1.length; i++) {
    for (let j = 1; j <= clean2.length; j++) {
      const cost = clean1[i - 1] === clean2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  const maxLen = Math.max(clean1.length, clean2.length);
  return Math.round(((maxLen - dp[clean1.length][clean2.length]) / maxLen) * 100);
}

export default function App() {
  const [activePage, setActivePage] = useState('Home');
  const [loggedInUser, setLoggedInUser] = useState('');
  const [loginInput, setLoginInput] = useState('');
  const [loginModal, setLoginModal] = useState(false);

  const [booksData, setBooksData] = useState([]);
  const [portalData, setPortalData] = useState([]);
  const [results, setResults] = useState([]);
  const [noticeModal, setNoticeModal] = useState(null);
  const [clientName, setClientName] = useState('Shree Balaji Industrial Enterprises');
  const [monthYear, setMonthYear] = useState('Dec-2026');
  const [savedReports, setSavedReports] = useState([]);
  const [saving, setSaving] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const navigateTo = (page) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('http://localhost:8080/api/reports/all');
      if (res.ok) setSavedReports((await res.json()).reverse());
    } catch (err) {}
  };

  useEffect(() => { fetchHistory(); }, []);

  const handleFileUpload = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target.result, { type: 'binary' });
      const json = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
      if (type === 'books') setBooksData(json);
      else setPortalData(json);
    };
    reader.readAsBinaryString(file);
  };

  const downloadSampleTemplates = () => {
    const booksCsv = `GSTIN,Vendor,InvoiceNo,TaxAmount\n09AAACH7409R1ZZ,Shree Balaji Traders,INV-2026/001,18000\n09AABCU9603R1ZM,Noida Steel & Alloys Ltd,BILL-889,54000\n09AAACR5055K1Z7,Ghaziabad Packaging Corp,TAX-404,36000\n09AADCS1234F1Z2,Apex Industrial Logistics,APX-112,27000`;
    const portalCsv = `GSTIN,Vendor,InvoiceNo,TaxAmount\n09AAACH7409R1ZZ,Shree Balaji Traders,INV20261,18000\n09AABCU9603R1ZM,Noida Steel & Alloys Ltd,BILL-898,54000\n09AADCS1234F1Z2,Apex Industrial Logistics,APX-112,21000`;

    const dl = (c, f) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([c], { type: 'text/csv;charset=utf-8;' }));
      a.download = f;
      a.click();
    };
    dl(booksCsv, 'Purchase_Register_Template.csv');
    setTimeout(() => dl(portalCsv, 'GSTR_2B_Portal_Template.csv'), 350);
  };

  const runReconciliation = () => {
    const used = new Set();
    const out = booksData.map((b) => {
      let bestIdx = -1, bestScore = 0;
      portalData.forEach((p, i) => {
        if (!used.has(i) && String(b.GSTIN).trim().toUpperCase() === String(p.GSTIN).trim().toUpperCase()) {
          const sc = calculateSimilarity(b.InvoiceNo, p.InvoiceNo);
          if (sc > bestScore) { bestScore = sc; bestIdx = i; }
        }
      });
      if (bestIdx !== -1 && bestScore >= 80) {
        used.add(bestIdx);
        const p = portalData[bestIdx];
        const diff = Math.abs(Number(b.TaxAmount) - Number(p.TaxAmount));
        if (bestScore === 100 && diff <= 1) return { ...b, status: 'EXACT_MATCH', score: 100, note: 'Verified & Eligible for ITC Claim' };
        if (diff <= 1) return { ...b, status: 'PROBABLE_MATCH', score: bestScore, note: `Invoice format/typo reconciled (${b.InvoiceNo} vs ${p.InvoiceNo})` };
        return { ...b, status: 'TAX_MISMATCH', score: bestScore, note: `Tax variance of ₹${diff} detected (Portal: ₹${p.TaxAmount})` };
      }
      return { ...b, status: 'MISSING_IN_2B', score: 0, note: 'Pending vendor filing on GST Portal — ITC blocked' };
    });
    setResults(out);
  };

  const exactCount = results.filter((r) => r.status === 'EXACT_MATCH').length;
  const probableCount = results.filter((r) => r.status === 'PROBABLE_MATCH').length;
  const mismatchCount = results.filter((r) => r.status === 'MISSING_IN_2B' || r.status === 'TAX_MISMATCH').length;
  const totalRiskITC = results.filter((r) => r.status === 'MISSING_IN_2B' || r.status === 'TAX_MISMATCH').reduce((a, r) => a + Number(r.TaxAmount || 0), 0);

  const saveToDatabase = async () => {
    setSaving(true);
    try {
      const res = await fetch('http://localhost:8080/api/reports/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName, monthYear, totalInvoices: results.length, exactMatched: exactCount, probableMatched: probableCount, mismatchedCount: mismatchCount, itcAtRisk: totalRiskITC })
      });
      if (res.ok) { alert('Audit Report Successfully Archived in Enterprise Repository!'); fetchHistory(); }
    } catch (e) { alert('Audit Server is offline. Please ensure backend is running on port 8080.'); }
    setSaving(false);
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (!loginInput.trim()) return;
    setLoggedInUser(loginInput.trim());
    setClientName(loginInput.trim());
    setLoginModal(false);
  };

  const navItems = ['Home', 'Solutions', 'Reconciliation Portal', 'Industries', 'Workflow', 'Pricing', 'Contact'];

  const faqs = [
    { q: 'How does TaxSync AI ensure the confidentiality of our financial and GST records?', a: 'TaxSync AI processes all uploaded Purchase Registers and GSTR-2B spreadsheets locally within your browser environment. Raw invoice line items never leave your workstation.' },
    { q: 'How does the reconciliation engine handle supplier invoice numbering discrepancies?', a: 'Our matching algorithm normalizes delimiters, prefixes, and leading zeros while applying edit-distance scoring to automatically reconcile minor formatting or typing differences.' },
    { q: 'Is TaxSync AI suitable for Chartered Accountant firms handling multiple GSTINs?', a: 'Yes. CA firms and enterprise tax teams can switch across client entities, generate standardized audit logs, and dispatch automated supplier compliance notices.' },
    { q: 'What file formats are supported for reconciliation?', a: 'The workbench natively supports standard Microsoft Excel (.xlsx, .xls) and Comma-Separated Values (.csv) exports directly from Tally Prime, SAP, Zoho Books, and the GST Portal.' }
  ];

  const lightBgStyle = {
    backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.25), rgba(240, 247, 255, 0.30)), url('/bg.png')`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed'
  };

  return (
      <div style={{ ...lightBgStyle, color: '#0b192c', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

        {/* TOP CORPORATE ANNOUNCEMENT BAR */}
        <div style={{ background: '#0b192c', color: '#e2e8f0', fontSize: '12px', padding: '8px 32px' }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <span>Enterprise Tax Compliance Suite • Compliant with FY 2026-27 GSTR-2B & ITC Guidelines</span>
            <span>Support: compliance@taxsyncai.in | 24/7 Enterprise Helpdesk</span>
          </div>
        </div>

        {/* 1. OFFICIAL MULTI-PAGE NAVBAR WITH BLUE TICK ON ACTIVE TAB */}
        <nav style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(255, 255, 255, 0.96)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #dbeafe', padding: '12px 28px', boxShadow: '0 2px 10px rgba(11,25,44,0.05)' }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <button onClick={() => navigateTo('Home')} style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: 0 }}>
              <img src="/logo.png" alt="TaxSync AI" style={{ height: '42px', objectFit: 'contain' }} onError={(e) => { e.target.style.display = 'none'; }} />
              <div style={{ textAlign: 'left' }}>
              <span style={{ fontSize: '21px', fontWeight: '800', color: '#0b192c', letterSpacing: '-0.5px' }}>
                TaxSync <span style={{ background: '#0066ff', color: 'white', padding: '2px 8px', borderRadius: '6px', fontSize: '15px' }}>AI</span>
              </span>
                <div style={{ fontSize: '10px', fontWeight: '700', color: '#0284c7', letterSpacing: '1.2px' }}>SMART TAX AUTOMATION</div>
              </div>
            </button>

            <div style={{ display: 'flex', gap: '8px', fontSize: '14px', fontWeight: '600', flexWrap: 'wrap' }}>
              {navItems.map((item) => {
                const isSelected = activePage === item;
                return (
                    <button
                        key={item}
                        onClick={() => navigateTo(item)}
                        style={{
                          color: isSelected ? '#0066ff' : '#334155',
                          background: isSelected ? '#eff6ff' : 'transparent',
                          padding: '7px 12px',
                          borderRadius: '8px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          border: isSelected ? '1px solid #bfdbfe' : '1px solid transparent',
                          fontWeight: isSelected ? '700' : '600',
                          fontSize: '13px',
                          cursor: 'pointer'
                        }}
                    >
                      {isSelected && <Check size={15} color="#0066ff" strokeWidth={3} />}
                      {item}
                    </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              {loggedInUser ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ background: '#eff6ff', color: '#0066ff', border: '1px solid #bfdbfe', padding: '8px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={15} color="#0066ff" /> {loggedInUser}
                </span>
                    <button onClick={() => setLoggedInUser('')} title="Logout" style={{ background: '#fee2e2', color: '#991b1b', border: 'none', padding: '9px 11px', borderRadius: '8px', cursor: 'pointer' }}>
                      <LogOut size={15} />
                    </button>
                  </div>
              ) : (
                  <button onClick={() => setLoginModal(true)} style={{ background: 'white', color: '#0b192c', border: '1px solid #cbd5e1', padding: '9px 16px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
                    Client Login
                  </button>
              )}
              <button onClick={() => navigateTo('Reconciliation Portal')} style={{ background: 'linear-gradient(135deg, #0066ff, #0099ff)', color: 'white', padding: '10px 18px', borderRadius: '8px', border: 'none', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}>
                Launch Portal →
              </button>
            </div>
          </div>
        </nav>

        {/* DYNAMIC PAGE CONTENT AREA (ONLY SHOWS SELECTED PAGE) */}
        <main style={{ flex: 1 }}>

          {/* ==================== PAGE 1: HOME ==================== */}
          {activePage === 'Home' && (
              <div>
                <header style={{ padding: '64px 32px 56px' }}>
                  <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '40px', alignItems: 'center' }}>
                    <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(8px)', padding: '36px', borderRadius: '20px', border: '1px solid #dbeafe', boxShadow: '0 16px 40px rgba(11,25,44,0.08)' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#eff6ff', border: '1px solid #bae6fd', color: '#0369a1', padding: '6px 14px', borderRadius: '999px', fontSize: '12px', fontWeight: '700', marginBottom: '18px' }}>
                        <ShieldCheck size={15} color="#0066ff" /> Trusted Automated Tax Compliance Platform
                      </div>
                      <h1 style={{ fontSize: '42px', lineHeight: '1.15', fontWeight: '800', color: '#0b192c', margin: '0 0 16px', letterSpacing: '-1px' }}>
                        Full-Stack B2B GST & <span style={{ color: '#0066ff' }}>Invoice Reconciliation</span>
                      </h1>
                      <p style={{ fontSize: '16px', lineHeight: '1.65', color: '#334155', margin: '0 0 28px' }}>
                        Eliminate manual spreadsheet auditing and safeguard your Input Tax Credit (ITC). TaxSync AI automates multi-parameter GSTR-2B matching, detects vendor invoicing discrepancies, and streamlines statutory compliance.
                      </p>
                      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                        <button onClick={() => navigateTo('Reconciliation Portal')} style={{ background: '#0066ff', color: 'white', padding: '14px 26px', borderRadius: '10px', border: 'none', fontWeight: '700', fontSize: '15px', display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', boxShadow: '0 6px 18px rgba(0,102,255,0.28)' }}>
                          Start Reconciliation <ArrowRight size={18} />
                        </button>
                        <button onClick={downloadSampleTemplates} style={{ background: 'white', color: '#0b192c', border: '1px solid #cbd5e1', padding: '14px 20px', borderRadius: '10px', fontWeight: '700', fontSize: '14px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <Download size={17} color="#0066ff" /> Download CSV Templates
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: '20px', marginTop: '28px', fontSize: '13px', color: '#1e293b', fontWeight: '600', flexWrap: 'wrap' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle2 size={16} color="#0066ff" /> 100% Local Data Confidentiality</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle2 size={16} color="#0066ff" /> Chrome Extension Ready</span>
                      </div>
                    </div>

                    <div style={{ background: 'rgba(255, 255, 255, 0.94)', padding: '32px', borderRadius: '20px', boxShadow: '0 20px 50px rgba(11,25,44,0.1)', border: '1px solid #dbeafe', textAlign: 'center' }}>
                      <img src="/logo.png" alt="TaxSync AI" style={{ maxWidth: '220px', width: '100%', margin: '0 auto 18px' }} onError={(e) => { e.target.style.display = 'none'; }} />
                      <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '12px', textAlign: 'left', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#0066ff', letterSpacing: '1px', marginBottom: '10px' }}>COMPLIANCE ENGINE SPECIFICATIONS</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '7px 0', borderBottom: '1px solid #e2e8f0' }}>
                          <span style={{ color: '#64748b' }}>Verification Standard</span>
                          <span style={{ fontWeight: '700', color: '#0b192c' }}>7-Point GSTN Schema</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '7px 0', borderBottom: '1px solid #e2e8f0' }}>
                          <span style={{ color: '#64748b' }}>Discrepancy Detection</span>
                          <span style={{ fontWeight: '700', color: '#059669' }}>AI Fuzzy & Tolerance Match</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '7px 0' }}>
                          <span style={{ color: '#64748b' }}>Client Workspace</span>
                          <span style={{ fontWeight: '700', color: '#0066ff' }}>{loggedInUser ? `Active (${loggedInUser})` : 'Ready'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </header>

                <section style={{ background: '#0b192c', color: 'white', padding: '36px 32px' }}>
                  <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', textAlign: 'center' }}>
                    <div><div style={{ fontSize: '32px', fontWeight: '800', color: '#38bdf8' }}>1.72 Cr+</div><div style={{ fontSize: '13px', color: '#cbd5e1', marginTop: '4px' }}>Registered GST Taxpayers Across India</div></div>
                    <div><div style={{ fontSize: '32px', fontWeight: '800', color: '#38bdf8' }}>39.7%</div><div style={{ fontSize: '13px', color: '#cbd5e1', marginTop: '4px' }}>Invoices Impacted by Late/Mismatched Filings</div></div>
                    <div><div style={{ fontSize: '32px', fontWeight: '800', color: '#38bdf8' }}>4.52 Lakh+</div><div style={{ fontSize: '13px', color: '#cbd5e1', marginTop: '4px' }}>Chartered Accountants Managing Compliance</div></div>
                    <div><div style={{ fontSize: '32px', fontWeight: '800', color: '#38bdf8' }}>80%</div><div style={{ fontSize: '13px', color: '#cbd5e1', marginTop: '4px' }}>Faster Monthly Reconciliation Turnaround</div></div>
                  </div>
                </section>
              </div>
          )}

          {/* ==================== PAGE 2: SOLUTIONS ==================== */}
          {activePage === 'Solutions' && (
              <section style={{ padding: '56px 32px', maxWidth: '1240px', margin: '0 auto' }}>
                <div style={{ background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(8px)', padding: '28px', borderRadius: '16px', textAlign: 'center', maxWidth: '760px', margin: '0 auto 36px', border: '1px solid #dbeafe' }}>
                  <span style={{ color: '#0066ff', fontWeight: '700', fontSize: '12px', letterSpacing: '1.2px' }}>CORE PLATFORM SOLUTIONS</span>
                  <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0b192c', margin: '8px 0 10px' }}>Precision Tax Intelligence for Modern Finance Teams</h2>
                  <p style={{ color: '#475569', fontSize: '15px', margin: 0 }}>Designed to eliminate manual audit bottlenecks, prevent statutory penalties, and maximize eligible Input Tax Credit.</p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
                  {[
                    { icon: <Cpu size={24} color="#0066ff" />, title: 'Intelligent Fuzzy Reconciliation', desc: 'Automatically resolves invoice number formatting variations, delimiter mismatches, and minor typographical errors across supplier records.' },
                    { icon: <Lock size={24} color="#0066ff" />, title: 'Client-Side Data Confidentiality', desc: 'All spreadsheet parsing and matching execute locally inside your browser—ensuring sensitive financial ledgers never leave your premises.' },
                    { icon: <Send size={24} color="#0066ff" />, title: 'Automated Supplier Follow-Ups', desc: 'Generates structured compliance notices for missing or mismatched GSTR-1 filings so vendors rectify errors prior to return deadlines.' },
                    { icon: <Globe size={24} color="#0066ff" />, title: 'Browser-Native Extension', desc: 'Integrates directly into your daily Chrome workflow alongside the official GST portal without requiring complex ERP migrations.' },
                    { icon: <FileCheck2 size={24} color="#0066ff" />, title: 'Centralized Audit Repository', desc: 'Maintains persistent monthly reconciliation summaries, mismatch counts, and ITC risk logs for seamless statutory audits.' },
                    { icon: <BarChart3 size={24} color="#0066ff" />, title: 'Working Capital Protection', desc: 'Provides instant visibility into blocked Input Tax Credit (₹) by vendor and period so finance leaders can prioritize recovery.' }
                  ].map((feat, idx) => (
                      <div key={idx} style={{ background: 'rgba(255,255,255,0.95)', padding: '28px', borderRadius: '14px', border: '1px solid #dbeafe', boxShadow: '0 8px 24px rgba(11,25,44,0.06)' }}>
                        <div style={{ background: '#e0f2fe', width: '48px', height: '48px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
                          {feat.icon}
                        </div>
                        <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#0b192c', margin: '0 0 10px' }}>{feat.title}</h3>
                        <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#475569', margin: 0 }}>{feat.desc}</p>
                      </div>
                  ))}
                </div>
              </section>
          )}

          {/* ==================== PAGE 3: RECONCILIATION PORTAL ==================== */}
          {activePage === 'Reconciliation Portal' && (
              <section style={{ padding: '48px 32px', maxWidth: '1180px', margin: '0 auto' }}>
                <div style={{ background: 'rgba(255,255,255,0.94)', backdropFilter: 'blur(8px)', padding: '32px', borderRadius: '18px', border: '1px solid #dbeafe', boxShadow: '0 16px 40px rgba(11,25,44,0.08)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                      <span style={{ color: '#0066ff', fontWeight: '700', fontSize: '12px', letterSpacing: '1.2px' }}>STATUTORY RECONCILIATION WORKBENCH</span>
                      <h2 style={{ fontSize: '30px', fontWeight: '800', color: '#0b192c', margin: '6px 0 0' }}>GSTR-2B & Purchase Register Verification Portal</h2>
                    </div>
                    <button onClick={downloadSampleTemplates} style={{ background: '#eff6ff', color: '#0066ff', border: '1px solid #bfdbfe', padding: '10px 18px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Download size={16} color="#0066ff" /> Download Sample CSV Files
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', background: '#f8fafc', padding: '18px', borderRadius: '12px', marginBottom: '16px', border: '1px solid #e2e8f0' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748b' }}>TAXPAYER / CLIENT LEGAL NAME</label>
                      <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', marginTop: '4px', fontWeight: '600', color: '#0b192c' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: '#64748b' }}>TAX RETURN PERIOD</label>
                      <input type="text" value={monthYear} onChange={(e) => setMonthYear(e.target.value)} style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', marginTop: '4px', fontWeight: '600', color: '#0b192c' }} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                    <div style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', border: '2px dashed #94a3b8' }}>
                      <h3 style={{ margin: '0 0 8px', color: '#0b192c', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px' }}>
                        <FileSpreadsheet size={20} color="#0066ff" /> 1. Upload Purchase Register (.xlsx, .csv)
                      </h3>
                      <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => handleFileUpload(e, 'books')} />
                      <p style={{ fontSize: '13px', color: '#0b192c', marginTop: '10px', marginBottom: 0 }}>Records Loaded: <b>{booksData.length}</b></p>
                    </div>

                    <div style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', border: '2px dashed #94a3b8' }}>
                      <h3 style={{ margin: '0 0 8px', color: '#0b192c', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px' }}>
                        <Upload size={20} color="#0066ff" /> 2. Upload GSTR-2B Statement (.xlsx, .csv)
                      </h3>
                      <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => handleFileUpload(e, 'portal')} />
                      <p style={{ fontSize: '13px', color: '#0b192c', marginTop: '10px', marginBottom: 0 }}>Records Loaded: <b>{portalData.length}</b></p>
                    </div>
                  </div>

                  <button onClick={runReconciliation} disabled={!booksData.length || !portalData.length} style={{ marginTop: '16px', width: '100%', background: (booksData.length && portalData.length) ? '#0066ff' : '#94a3b8', color: 'white', padding: '15px', borderRadius: '10px', fontSize: '16px', fontWeight: '700', border: 'none', cursor: (booksData.length && portalData.length) ? 'pointer' : 'not-allowed' }}>
                    {booksData.length && portalData.length ? `Run Reconciliation Engine (${booksData.length} Purchase Records vs ${portalData.length} Portal Records)` : 'Upload Both Purchase Register & GSTR-2B Files to Begin Reconciliation'}
                  </button>

                  {results.length > 0 && (
                      <>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginTop: '22px' }}>
                          <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '10px', borderLeft: '5px solid #10b981' }}><div style={{ fontSize: '12px', fontWeight: '700', color: '#64748b' }}>EXACT VERIFIED</div><div style={{ fontSize: '26px', fontWeight: '800' }}>{exactCount}</div></div>
                          <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '10px', borderLeft: '5px solid #eab308' }}><div style={{ fontSize: '12px', fontWeight: '700', color: '#64748b' }}>AI FUZZY RECONCILED</div><div style={{ fontSize: '26px', fontWeight: '800' }}>{probableCount}</div></div>
                          <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '10px', borderLeft: '5px solid #ef4444' }}><div style={{ fontSize: '12px', fontWeight: '700', color: '#64748b' }}>DISCREPANCIES</div><div style={{ fontSize: '26px', fontWeight: '800', color: '#ef4444' }}>{mismatchCount}</div></div>
                          <div style={{ background: '#f8fafc', padding: '18px', borderRadius: '10px', borderLeft: '5px solid #0066ff' }}><div style={{ fontSize: '12px', fontWeight: '700', color: '#64748b' }}>BLOCKED ITC EXPOSURE</div><div style={{ fontSize: '26px', fontWeight: '800', color: '#0066ff' }}>₹{totalRiskITC.toLocaleString()}</div></div>
                        </div>

                        <button onClick={saveToDatabase} disabled={saving} style={{ marginTop: '16px', background: '#059669', color: 'white', border: 'none', padding: '12px 22px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <Database size={18} /> {saving ? 'Archiving...' : 'Archive Report to Audit Repository'}
                        </button>

                        <div style={{ overflowX: 'auto', marginTop: '16px', borderRadius: '12px', border: '1px solid #cbd5e1' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                            <thead style={{ background: '#0b192c', color: 'white', textAlign: 'left' }}>
                            <tr><th style={{ padding: '14px' }}>Supplier & GSTIN</th><th style={{ padding: '14px' }}>Invoice Number</th><th style={{ padding: '14px' }}>Tax Amount</th><th style={{ padding: '14px' }}>Status</th><th style={{ padding: '14px' }}>Remarks</th><th style={{ padding: '14px' }}>Action</th></tr>
                            </thead>
                            <tbody>
                            {results.map((r, i) => (
                                <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                  <td style={{ padding: '14px' }}><b>{r.Vendor}</b><div style={{ fontSize: '12px', color: '#64748b' }}>{r.GSTIN}</div></td>
                                  <td style={{ padding: '14px', fontWeight: '700' }}>{r.InvoiceNo}</td>
                                  <td style={{ padding: '14px', fontWeight: '600' }}>₹{Number(r.TaxAmount).toLocaleString()}</td>
                                  <td style={{ padding: '14px' }}><span style={{ padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', background: r.status === 'EXACT_MATCH' ? '#dcfce7' : r.status === 'PROBABLE_MATCH' ? '#fef9c3' : '#fee2e2', color: r.status === 'EXACT_MATCH' ? '#166534' : r.status === 'PROBABLE_MATCH' ? '#854d0e' : '#991b1b' }}>{r.status} ({r.score}%)</span></td>
                                  <td style={{ padding: '14px' }}>{r.note}</td>
                                  <td style={{ padding: '14px' }}>{(r.status === 'MISSING_IN_2B' || r.status === 'TAX_MISMATCH') && (<button onClick={() => setNoticeModal(r)} style={{ background: '#0066ff', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>Issue Notice</button>)}</td>
                                </tr>
                            ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                  )}

                  {savedReports.length > 0 && (
                      <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid #e2e8f0' }}>
                        <h3 style={{ margin: '0 0 14px', color: '#0b192c', display: 'flex', alignItems: 'center', gap: '8px' }}><History size={20} color="#0066ff" /> Enterprise Compliance Audit Archive</h3>
                        <div style={{ overflowX: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                            <thead style={{ background: '#f8fafc', textAlign: 'left', borderBottom: '2px solid #e2e8f0' }}>
                            <tr><th style={{ padding: '10px' }}>Audit Ref</th><th style={{ padding: '10px' }}>Taxpayer Entity</th><th style={{ padding: '10px' }}>Period</th><th style={{ padding: '10px' }}>Invoices</th><th style={{ padding: '10px' }}>Verified</th><th style={{ padding: '10px' }}>Discrepancies</th><th style={{ padding: '10px' }}>ITC at Risk</th></tr>
                            </thead>
                            <tbody>
                            {savedReports.map((rep) => (
                                <tr key={rep.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                  <td style={{ padding: '10px', fontWeight: '700' }}>#AUD-{rep.id}</td><td style={{ padding: '10px', fontWeight: '600' }}>{rep.clientName}</td><td style={{ padding: '10px' }}>{rep.monthYear}</td><td style={{ padding: '10px' }}>{rep.totalInvoices}</td><td style={{ padding: '10px', color: '#166534', fontWeight: '700' }}>{rep.exactMatched + rep.probableMatched}</td><td style={{ padding: '10px', color: '#991b1b', fontWeight: '700' }}>{rep.mismatchedCount}</td><td style={{ padding: '10px', fontWeight: '800', color: '#0066ff' }}>₹{rep.itcAtRisk.toLocaleString()}</td>
                                </tr>
                            ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                  )}
                </div>
              </section>
          )}

          {/* ==================== PAGE 4: INDUSTRIES ==================== */}
          {activePage === 'Industries' && (
              <section style={{ padding: '56px 32px', maxWidth: '1240px', margin: '0 auto' }}>
                <div style={{ background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(8px)', padding: '28px', borderRadius: '16px', textAlign: 'center', maxWidth: '720px', margin: '0 auto 36px', border: '1px solid #dbeafe' }}>
                  <span style={{ color: '#0066ff', fontWeight: '700', fontSize: '12px', letterSpacing: '1.2px' }}>INDUSTRY VERTICALS</span>
                  <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0b192c', margin: '8px 0 0' }}>Tailored for High-Compliance B2B Sectors</h2>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
                  {[
                    { icon: <Users size={24} color="#0066ff" />, title: 'Chartered Accountants', desc: 'Automate monthly GSTR-2B reconciliation across dozens of SME clients simultaneously with centralized reporting.' },
                    { icon: <Building2 size={24} color="#0066ff" />, title: 'Manufacturing & MSMEs', desc: 'Track raw material supplier compliance and prevent blocked working capital across industrial supply chains.' },
                    { icon: <Globe size={24} color="#0066ff" />, title: 'Wholesale & FMCG', desc: 'Reconcile thousands of high-frequency distributor invoices in seconds without manual spreadsheet bottlenecks.' },
                    { icon: <FileCheck2 size={24} color="#0066ff" />, title: 'Logistics & Infra', desc: 'Verify multi-state IGST/CGST vendor filings before releasing vendor payouts and contractor bills.' }
                  ].map((ind, i) => (
                      <div key={i} style={{ padding: '28px', borderRadius: '14px', border: '1px solid #dbeafe', background: 'rgba(255,255,255,0.95)', boxShadow: '0 8px 24px rgba(11,25,44,0.06)' }}>
                        <div style={{ background: '#f0f7ff', width: '48px', height: '48px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>{ind.icon}</div>
                        <h4 style={{ fontSize: '18px', fontWeight: '700', color: '#0b192c', margin: '0 0 10px' }}>{ind.title}</h4>
                        <p style={{ fontSize: '14px', color: '#475569', lineHeight: '1.6', margin: 0 }}>{ind.desc}</p>
                      </div>
                  ))}
                </div>
              </section>
          )}

          {/* ==================== PAGE 5: WORKFLOW ==================== */}
          {activePage === 'Workflow' && (
              <section style={{ padding: '56px 32px', maxWidth: '1240px', margin: '0 auto' }}>
                <div style={{ background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(8px)', padding: '28px', borderRadius: '16px', textAlign: 'center', maxWidth: '720px', margin: '0 auto 36px', border: '1px solid #dbeafe' }}>
                  <span style={{ color: '#0066ff', fontWeight: '700', fontSize: '12px', letterSpacing: '1.2px' }}>OPERATIONAL WORKFLOW</span>
                  <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0b192c', margin: '8px 0 0' }}>Streamlined Four-Stage Audit Pipeline</h2>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
                  {[
                    { step: '01', title: 'Local File Ingestion', desc: 'Import Purchase Register and GSTR-2B statements directly within your browser with zero external server upload.' },
                    { step: '02', title: 'Intelligent Normalization', desc: 'Standardize invoice strings, special delimiters, leading zeros, and tax rounding tolerances automatically.' },
                    { step: '03', title: 'Discrepancy Isolation', desc: 'Categorize verified claims, typo matches, tax variances, and missing vendor filings with exact ITC risk exposure.' },
                    { step: '04', title: 'Notice & Archival', desc: 'Dispatch automated compliance reminders to suppliers and archive audit summaries in the repository.' }
                  ].map((item, i) => (
                      <div key={i} style={{ padding: '28px', borderRadius: '14px', border: '1px solid #dbeafe', background: 'rgba(255,255,255,0.95)', boxShadow: '0 8px 24px rgba(11,25,44,0.06)' }}>
                        <div style={{ fontSize: '32px', fontWeight: '900', color: '#0066ff', marginBottom: '12px' }}>{item.step}</div>
                        <h4 style={{ fontSize: '18px', fontWeight: '700', color: '#0b192c', margin: '0 0 10px' }}>{item.title}</h4>
                        <p style={{ fontSize: '14px', color: '#475569', lineHeight: '1.6', margin: 0 }}>{item.desc}</p>
                      </div>
                  ))}
                </div>
              </section>
          )}

          {/* ==================== PAGE 6: PRICING ==================== */}
          {activePage === 'Pricing' && (
              <section style={{ padding: '56px 32px', maxWidth: '1180px', margin: '0 auto' }}>
                <div style={{ background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(8px)', padding: '28px', borderRadius: '16px', textAlign: 'center', maxWidth: '720px', margin: '0 auto 36px', border: '1px solid #dbeafe' }}>
                  <span style={{ color: '#0066ff', fontWeight: '700', fontSize: '12px', letterSpacing: '1.2px' }}>LICENSING & SUBSCRIPTIONS</span>
                  <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#0b192c', margin: '8px 0 0' }}>Flexible Plans for Businesses & Tax Practitioners</h2>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '24px' }}>
                  {[
                    { name: 'MSME Starter', price: '₹0', period: '/ forever free', features: ['Up to 100 Invoices / Month', '100% Local Browser Processing', 'Exact & Fuzzy Reconciliation', 'Standard Discrepancy Summary'], highlight: false },
                    { name: 'Business Pro', price: '₹499', period: '/ month', features: ['Unlimited Monthly Reconciliations', 'Automated Vendor Compliance Notices', 'Persistent Audit Archive History', 'Priority GST Schema Updates'], highlight: true },
                    { name: 'CA Firm Enterprise', price: '₹1,999', period: '/ month', features: ['Multi-GSTIN Client Management (Up to 100 Clients)', 'Bulk Reconciliation & Audit Reports', 'Dedicated Enterprise Support', 'Custom Compliance Workflows'], highlight: false }
                  ].map((plan, i) => (
                      <div key={i} style={{ background: plan.highlight ? '#0b192c' : 'rgba(255,255,255,0.96)', color: plan.highlight ? 'white' : '#0b192c', padding: '32px', borderRadius: '16px', border: plan.highlight ? '2px solid #0066ff' : '1px solid #dbeafe', boxShadow: '0 12px 30px rgba(11,25,44,0.08)' }}>
                        <div style={{ fontSize: '14px', fontWeight: '700', color: plan.highlight ? '#38bdf8' : '#0066ff' }}>{plan.name}</div>
                        <div style={{ fontSize: '36px', fontWeight: '800', margin: '12px 0' }}>{plan.price} <span style={{ fontSize: '14px', fontWeight: '500', opacity: 0.7 }}>{plan.period}</span></div>
                        <ul style={{ listStyle: 'none', padding: 0, margin: '24px 0', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '14px' }}>
                          {plan.features.map((f, idx) => (<li key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><CheckCircle2 size={16} color={plan.highlight ? '#38bdf8' : '#0066ff'} /> {f}</li>))}
                        </ul>
                        <button onClick={() => navigateTo('Reconciliation Portal')} style={{ width: '100%', padding: '12px', borderRadius: '8px', background: plan.highlight ? '#0066ff' : '#eff6ff', color: plan.highlight ? 'white' : '#0066ff', fontWeight: '700', border: 'none', fontSize: '14px', cursor: 'pointer' }}>Select Plan</button>
                      </div>
                  ))}
                </div>
              </section>
          )}

          {/* ==================== PAGE 7: CONTACT & FAQ ==================== */}
          {activePage === 'Contact' && (
              <section style={{ padding: '56px 32px', maxWidth: '1180px', margin: '0 auto' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '36px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.94)', padding: '30px', borderRadius: '16px', border: '1px solid #dbeafe' }}>
                    <h2 style={{ fontSize: '26px', fontWeight: '800', color: '#0b192c', margin: '0 0 20px' }}>Frequently Asked Questions</h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {faqs.map((item, idx) => (
                          <div key={idx} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', background: 'white' }}>
                            <button onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)} style={{ width: '100%', padding: '16px 18px', background: 'white', border: 'none', textAlign: 'left', fontWeight: '700', fontSize: '14px', color: '#0b192c', display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }}>
                              {item.q} <ChevronDown size={18} />
                            </button>
                            {openFaq === idx && (<div style={{ padding: '0 18px 16px', fontSize: '13px', color: '#475569', lineHeight: '1.6' }}>{item.a}</div>)}
                          </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.96)', padding: '30px', borderRadius: '16px', border: '1px solid #dbeafe' }}>
                    <h3 style={{ margin: '0 0 8px', color: '#0b192c', fontSize: '22px' }}>Request Enterprise Onboarding</h3>
                    <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 20px' }}>Connect with our tax automation specialists for CA firm deployment.</p>
                    {contactSubmitted ? (
                        <div style={{ background: '#dcfce7', color: '#166534', padding: '16px', borderRadius: '8px', fontSize: '14px', fontWeight: '600' }}>Thank you! Our team will contact you within 24 hours.</div>
                    ) : (
                        <form onSubmit={(e) => { e.preventDefault(); setContactSubmitted(true); }} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          <input required type="text" placeholder="Full Name / CA Name" style={{ padding: '11px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', color: '#0b192c' }} />
                          <input required type="email" placeholder="Corporate Email Address" style={{ padding: '11px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', color: '#0b192c' }} />
                          <input required type="text" placeholder="Company / Firm Name" style={{ padding: '11px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', color: '#0b192c' }} />
                          <textarea rows={3} placeholder="Monthly Invoice Volume & Requirements" style={{ padding: '11px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', color: '#0b192c', fontFamily: 'inherit' }} />
                          <button type="submit" style={{ background: '#0066ff', color: 'white', border: 'none', padding: '13px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', fontSize: '14px' }}>Schedule Consultation</button>
                        </form>
                    )}
                  </div>
                </div>
              </section>
          )}

        </main>

        {/* 10. FOOTER */}
        <footer style={{ background: '#0b192c', color: '#cbd5e1', padding: '36px 32px 20px' }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '24px', borderBottom: '1px solid #1e293b', paddingBottom: '22px' }}>
            <div>
              <div style={{ fontSize: '20px', fontWeight: '800', color: 'white' }}>TaxSync <span style={{ color: '#38bdf8' }}>AI</span></div>
              <p style={{ fontSize: '13px', maxWidth: '400px', marginTop: '6px', color: '#94a3b8' }}>Full-Stack B2B GST & Invoice Reconciliation Platform. Empowering Indian enterprises and Chartered Accountants with accurate tax compliance automation.</p>
            </div>
            <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ color: 'white', fontWeight: '700' }}>CORPORATE OFFICE</div>
              <span><MapPin size={13} color="#38bdf8" /> NCR Industrial Hub, Ghaziabad, UP</span>
              <span><Mail size={13} color="#38bdf8" /> compliance@taxsyncai.in</span>
              <span><PhoneCall size={13} color="#38bdf8" /> +91 (120) 480-9200</span>
            </div>
          </div>
          <div style={{ maxWidth: '1240px', margin: '14px auto 0', fontSize: '12px', color: '#94a3b8', textAlign: 'center' }}>
            © 2026 TaxSync AI — Smart Tax Automation. All Rights Reserved.
          </div>
        </footer>

        {/* WORKING CLIENT LOGIN MODAL */}
        {loginModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,25,44,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
              <form onSubmit={handleLoginSubmit} style={{ background: 'white', padding: '30px', borderRadius: '14px', maxWidth: '400px', width: '90%' }}>
                <h3 style={{ margin: '0 0 6px', color: '#0b192c' }}>Client & CA Portal Login</h3>
                <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 16px' }}>Enter your Firm Name, GSTIN, or Corporate Email</p>
                <input required type="text" value={loginInput} onChange={(e) => setLoginInput(e.target.value)} placeholder="e.g., Verma & Associates CA" style={{ width: '100%', padding: '10px', marginBottom: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', color: '#0b192c' }} />
                <input required type="password" placeholder="Password" style={{ width: '100%', padding: '10px', marginBottom: '16px', borderRadius: '8px', border: '1px solid #cbd5e1', color: '#0b192c' }} />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button type="button" onClick={() => setLoginModal(false)} style={{ padding: '9px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer', color: '#0b192c', background: 'white' }}>Cancel</button>
                  <button type="submit" style={{ padding: '9px 18px', borderRadius: '8px', border: 'none', background: '#0066ff', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Sign In</button>
                </div>
              </form>
            </div>
        )}

        {/* VENDOR NOTICE MODAL */}
        {noticeModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(11,25,44,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
              <div style={{ background: 'white', padding: '28px', borderRadius: '14px', maxWidth: '500px', width: '90%' }}>
                <h3 style={{ marginTop: 0, color: '#0b192c' }}>Automated Supplier Compliance Notice</h3>
                <textarea readOnly rows={6} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontFamily: 'inherit', fontSize: '13px', color: '#0b192c' }} value={`Dear ${noticeModal.Vendor} (${noticeModal.GSTIN}),\n\nInvoice No. ${noticeModal.InvoiceNo} (Tax: ₹${noticeModal.TaxAmount}) has a discrepancy: ${noticeModal.note}.\nKindly upload/amend this invoice in your GSTR-1 return.\n\nRegards,\n${clientName}`} />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '14px' }}>
                  <button onClick={() => setNoticeModal(null)} style={{ padding: '9px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer', color: '#0b192c', background: 'white' }}>Close</button>
                  <button onClick={() => { navigator.clipboard.writeText(`GST Notice for ${noticeModal.InvoiceNo}`); alert('Notice Copied!'); }} style={{ padding: '9px 18px', borderRadius: '8px', border: 'none', background: '#0066ff', color: 'white', fontWeight: '700', cursor: 'pointer' }}>Copy Notice</button>
                </div>
              </div>
            </div>
        )}
      </div>
  );
}
