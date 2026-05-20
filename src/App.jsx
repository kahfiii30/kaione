import { useState, useEffect } from 'react';
import './index.css';

// Komponen Modal Reusable
const Modal = ({ id, isOpen, onClose, title, children, onSubmit, footer }) => {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay active" id={id} onClick={(e) => { if (e.target.id === id) onClose(); }}>
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-footer">
          {footer ? footer : (
            <>
              <button className="btn btn-secondary" onClick={onClose}>Batal</button>
              <button className="btn btn-primary" onClick={onSubmit}>Simpan</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  // ===== STATE =====
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [currentDate, setCurrentDate] = useState(new Date().toISOString().split('T')[0]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Data State
  const [transaksi, setTransaksi] = useState([]);
  const [bank, setBank] = useState([
    { id: 'b1', nama: 'BCA', noRek: '', saldo: 0 },
    { id: 'b2', nama: 'Mandiri', noRek: '', saldo: 0 }
  ]);
  const [piutang, setPiutang] = useState([]);
  const [hutang, setHutang] = useState([]);
  const [aset, setAset] = useState([]);
  const [stokKendaraan, setStokKendaraan] = useState([]);
  const [modalUtama, setModalUtama] = useState(0);
  const [stokDuit, setStokDuit] = useState(0);
  const [saldoBank, setSaldoBank] = useState({});

  // Modals State
  const [modals, setModals] = useState({});
  const [formData, setFormData] = useState({});
  const [confirmData, setConfirmData] = useState(null);

  // ===== INITIALIZATION & PERSISTENCE =====
  useEffect(() => {
    const saved = localStorage.getItem('pembukuan_react_data');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.transaksi) setTransaksi(parsed.transaksi);
        if (parsed.bank) setBank(parsed.bank);
        if (parsed.piutang) setPiutang(parsed.piutang);
        if (parsed.hutang) setHutang(parsed.hutang);
        if (parsed.aset) setAset(parsed.aset);
        if (parsed.stokKendaraan) setStokKendaraan(parsed.stokKendaraan);
        if (parsed.modalUtama !== undefined) setModalUtama(parsed.modalUtama);
        if (parsed.stokDuit !== undefined) setStokDuit(parsed.stokDuit);
        if (parsed.saldoBank) setSaldoBank(parsed.saldoBank);
      } catch (e) {
        console.error('Failed parsing data', e);
      }
    }
  }, []);

  useEffect(() => {
    // Skip saving if empty initial load
    const dataToSave = { transaksi, bank, piutang, hutang, aset, stokKendaraan, modalUtama, stokDuit, saldoBank };
    localStorage.setItem('pembukuan_react_data', JSON.stringify(dataToSave));
  }, [transaksi, bank, piutang, hutang, aset, stokKendaraan, modalUtama, stokDuit, saldoBank]);

  // ===== UTILS =====
  const formatRp = (amount) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount || 0);
  const formatDate = (dateStr) => dateStr ? new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
  const parseMoney = (str) => Number(String(str).replace(/[^0-9]/g, ''));
  const generateId = () => Date.now().toString(36) + Math.random().toString(36).substring(2);

  const showToast = (message, type = 'info') => {
    const id = generateId();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  };

  const handleNav = (page) => {
    setCurrentPage(page);
    setIsSidebarOpen(false);
  };

  const openModal = (modalId, initialData = {}) => {
    setFormData(initialData);
    setModals({ ...modals, [modalId]: true });
  };
  const closeModal = (modalId) => setModals({ ...modals, [modalId]: false });

  // ===== ACTIONS =====
  const deleteItem = (type, id) => {
    if (type === 'transaksi') setTransaksi(prev => prev.filter(x => x.id !== id));
    if (type === 'bank') setBank(prev => prev.filter(x => x.id !== id));
    if (type === 'piutang') setPiutang(prev => prev.filter(x => x.id !== id));
    if (type === 'hutang') setHutang(prev => prev.filter(x => x.id !== id));
    if (type === 'aset') setAset(prev => prev.filter(x => x.id !== id));
    if (type === 'stokKendaraan') setStokKendaraan(prev => prev.filter(x => x.id !== id));
    
    showToast('Data dihapus', 'success');
    closeModal('confirm');
  };

  // HANDLERS UNTUK FORM
  const handleChange = (e) => {
    const { name, value, className } = e.target;
    if (className.includes('money')) {
      const num = parseMoney(value);
      setFormData({ ...formData, [name]: num ? num.toLocaleString('id-ID') : '' });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const saveTransaksi = () => {
    const { id, keterangan, jumlah, tipe, kategori } = formData;
    const numJumlah = parseMoney(jumlah);
    if (!keterangan || numJumlah <= 0) return showToast('Data tidak valid', 'error');

    const item = { id: id || generateId(), tanggal: currentDate, keterangan, jumlah: numJumlah, tipe: tipe || 'pengeluaran', kategori: kategori || 'umum' };
    
    if (id) {
      setTransaksi(prev => prev.map(t => t.id === id ? item : t));
    } else {
      setTransaksi(prev => [...prev, item]);
    }
    
    showToast('Transaksi disimpan', 'success');
    closeModal('transaksi');
  };

  const saveBank = () => {
    const { id, nama, noRek, saldo } = formData;
    if (!nama) return showToast('Nama harus diisi', 'error');
    
    const bankId = id || generateId();
    const numSaldo = parseMoney(saldo);

    if (id) {
      setBank(prev => prev.map(b => b.id === id ? { ...b, nama, noRek: noRek || '' } : b));
    } else {
      setBank(prev => [...prev, { id: bankId, nama, noRek: noRek || '', saldo: numSaldo }]);
    }
    
    setSaldoBank(prev => {
      const dayData = prev[currentDate] || {};
      return { ...prev, [currentDate]: { ...dayData, [bankId]: numSaldo } };
    });
    
    showToast('Bank disimpan', 'success');
    closeModal('bank');
  };

  const savePiutang = () => {
    const { id, nama, jumlah, keterangan, tanggal, lunas } = formData;
    if (!nama || parseMoney(jumlah) <= 0) return showToast('Data tidak valid', 'error');
    
    const item = { id: id || generateId(), nama, jumlah: parseMoney(jumlah), keterangan: keterangan || '', tanggal, lunas: lunas || false };
    if (id) setPiutang(prev => prev.map(p => p.id === id ? item : p));
    else setPiutang(prev => [...prev, item]);
    
    showToast('Piutang disimpan', 'success');
    closeModal('piutang');
  };

  const togglePiutangStatus = (id) => {
    setPiutang(prev => prev.map(p => p.id === id ? { ...p, lunas: !p.lunas } : p));
  };

  const saveHutang = () => {
    const { id, nama, jumlah, keterangan, tanggal, lunas } = formData;
    if (!nama || parseMoney(jumlah) <= 0) return showToast('Data tidak valid', 'error');
    
    const item = { id: id || generateId(), nama, jumlah: parseMoney(jumlah), keterangan: keterangan || '', tanggal, lunas: lunas || false };
    if (id) setHutang(prev => prev.map(h => h.id === id ? item : h));
    else setHutang(prev => [...prev, item]);
    
    showToast('Hutang disimpan', 'success');
    closeModal('hutang');
  };

  const toggleHutangStatus = (id) => {
    setHutang(prev => prev.map(h => h.id === id ? { ...h, lunas: !h.lunas } : h));
  };

  const saveAset = () => {
    const { id, nama, deskripsi, nilai } = formData;
    if (!nama) return showToast('Nama harus diisi', 'error');
    
    const item = { id: id || generateId(), nama, deskripsi: deskripsi || '', nilai: parseMoney(nilai) };
    if (id) setAset(prev => prev.map(a => a.id === id ? item : a));
    else setAset(prev => [...prev, item]);
    
    showToast('Aset disimpan', 'success');
    closeModal('aset');
  };

  const saveKendaraan = () => {
    const { id, nama, deskripsi, nilai } = formData;
    if (!nama) return showToast('Nama kendaraan harus diisi', 'error');
    
    const item = { id: id || generateId(), nama, deskripsi: deskripsi || '', nilai: parseMoney(nilai) };
    if (id) setStokKendaraan(prev => prev.map(k => k.id === id ? item : k));
    else setStokKendaraan(prev => [...prev, item]);
    
    showToast('Stok Kendaraan disimpan', 'success');
    closeModal('kendaraan');
  };

  const saveEditValue = () => {
    const val = parseMoney(formData.amount);
    if (formData.key === 'modalUtama') setModalUtama(val);
    else if (formData.key === 'stokDuit') setStokDuit(val);
    showToast('Nilai diperbarui', 'success');
    closeModal('editValue');
  };

  // ===== RENDER VIEWS =====
  const renderDashboard = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const totalSaldo = bank.reduce((sum, b) => {
      const dayData = saldoBank[todayStr];
      const val = (dayData && dayData[b.id] !== undefined) ? dayData[b.id] : (b.saldo || 0);
      return sum + val;
    }, 0);
    const totalPiutang = piutang.filter(p => !p.lunas).reduce((sum, p) => sum + p.jumlah, 0);
    const totalHutang = hutang.filter(h => !h.lunas).reduce((sum, h) => sum + h.jumlah, 0);
    const totalAset = aset.reduce((sum, a) => sum + a.nilai, 0);
    const kayaanBersih = totalSaldo + totalAset + totalPiutang - totalHutang + stokDuit;

    const txToday = transaksi.filter(t => t.tanggal === new Date().toISOString().split('T')[0]);
    const recentPiutang = piutang.filter(p => !p.lunas).slice(0, 3);
    const recentHutang = hutang.filter(h => !h.lunas).slice(0, 3);

    return (
      <div className="page-section active">
        <div className="stats-grid">
          <div className="stat-card blue">
            <div className="stat-card-top"><span className="stat-label">Total Saldo Bank</span><div className="stat-icon">🏦</div></div>
            <div className="stat-value">{formatRp(totalSaldo)}</div>
          </div>
          <div className="stat-card gold">
            <div className="stat-card-top"><span className="stat-label">Stok Duit Sendiri</span><div className="stat-icon">💵</div></div>
            <div className="stat-value">{formatRp(stokDuit)}</div>
          </div>
          <div className="stat-card green">
            <div className="stat-card-top"><span className="stat-label">Kekayaan Bersih</span><div className="stat-icon">💎</div></div>
            <div className="stat-value">{formatRp(kayaanBersih)}</div>
          </div>
        </div>

        <div className="section">
          <div className="section-header">
            <h3 className="section-title">📅 Transaksi Hari Ini</h3>
            <button className="btn btn-primary btn-sm" onClick={() => handleNav('harian')}>Lihat Semua →</button>
          </div>
          <div className="card">
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Keterangan</th><th>Kategori</th><th className="text-right">Jumlah</th></tr></thead>
                <tbody>
                  {txToday.length === 0 ? (
                    <tr><td colSpan="3" className="text-center text-muted" style={{padding:'20px'}}>Belum ada transaksi hari ini</td></tr>
                  ) : txToday.slice(0,5).map(t => (
                    <tr key={t.id}>
                      <td>{t.keterangan}</td>
                      <td><span className={`badge ${t.tipe === 'pemasukan' ? 'badge-success' : 'badge-danger'}`}>{t.kategori}</span></td>
                      <td className={`text-right money-cell ${t.tipe === 'pemasukan' ? 'money-positive' : 'money-negative'}`}>
                        {t.tipe === 'pemasukan' ? '+' : '-'}{formatRp(t.jumlah)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))', gap:'16px'}}>
          <div className="section">
            <div className="section-header"><h3 className="section-title">📥 Piutang Terbaru</h3></div>
            <div className="card"><div className="table-wrapper">
              <table>
                <thead><tr><th>Nama</th><th className="text-right">Jumlah</th><th>Status</th></tr></thead>
                <tbody>
                  {recentPiutang.length === 0 ? <tr><td colSpan="3" className="text-center text-muted">Kosong</td></tr> : 
                    recentPiutang.map(p => (
                      <tr key={p.id}><td>{p.nama}</td><td className="text-right money-cell">{formatRp(p.jumlah)}</td><td><span className="badge badge-warning">Belum</span></td></tr>
                    ))}
                </tbody>
              </table>
            </div></div>
          </div>
          <div className="section">
            <div className="section-header"><h3 className="section-title">📤 Hutang Terbaru</h3></div>
            <div className="card"><div className="table-wrapper">
              <table>
                <thead><tr><th>Nama</th><th className="text-right">Jumlah</th><th>Status</th></tr></thead>
                <tbody>
                  {recentHutang.length === 0 ? <tr><td colSpan="3" className="text-center text-muted">Kosong</td></tr> : 
                    recentHutang.map(h => (
                      <tr key={h.id}><td>{h.nama}</td><td className="text-right money-cell">{formatRp(h.jumlah)}</td><td><span className="badge badge-warning">Belum</span></td></tr>
                    ))}
                </tbody>
              </table>
            </div></div>
          </div>
        </div>
      </div>
    );
  };

  const renderHarian = () => {
    const txList = transaksi.filter(t => t.tanggal === currentDate);
    const masuk = txList.filter(t => t.tipe === 'pemasukan').reduce((s, t) => s + t.jumlah, 0);
    const keluar = txList.filter(t => t.tipe === 'pengeluaran').reduce((s, t) => s + t.jumlah, 0);
    const selisih = masuk - keluar;

    const goPrev = () => {
      const d = new Date(currentDate); d.setDate(d.getDate() - 1);
      setCurrentDate(d.toISOString().split('T')[0]);
    };
    const goNext = () => {
      const d = new Date(currentDate); d.setDate(d.getDate() + 1);
      setCurrentDate(d.toISOString().split('T')[0]);
    };

    return (
      <div className="page-section active">
        <div className="section">
          <div className="flex items-center justify-between flex-wrap gap-8">
            <div className="date-nav">
              <button className="btn-icon" onClick={goPrev}>◀</button>
              <div className="date-input-wrapper">
                <input type="date" value={currentDate} onChange={(e) => setCurrentDate(e.target.value)} />
              </div>
              <button className="btn-icon" onClick={goNext}>▶</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setCurrentDate(new Date().toISOString().split('T')[0])}>Hari Ini</button>
            </div>
            <button className="btn btn-primary" onClick={() => openModal('transaksi', { tipe: 'pengeluaran', kategori: 'umum' })}>
              ＋ Tambah Transaksi
            </button>
          </div>
        </div>

        <div className="daily-summary">
          <div className="daily-summary-card income">
            <span className="daily-summary-label">Total Pemasukan</span><span className="daily-summary-value">+{formatRp(masuk)}</span>
          </div>
          <div className="daily-summary-card expense">
            <span className="daily-summary-label">Total Pengeluaran</span><span className="daily-summary-value">-{formatRp(keluar)}</span>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">📋 Daftar Transaksi</span>
            <span className="text-muted">{txList.length} transaksi</span>
          </div>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th style={{width:'40px'}}>No</th><th>Keterangan</th><th>Kategori</th>
                  <th className="text-right">Pemasukan</th><th className="text-right">Pengeluaran</th><th style={{width:'90px'}}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {txList.length === 0 ? (
                  <tr><td colSpan="6" className="text-center text-muted" style={{padding:'30px'}}><div style={{fontSize:'32px'}}>📝</div>Belum ada catatan hari ini</td></tr>
                ) : txList.map((t, idx) => (
                  <tr key={t.id}>
                    <td>{idx + 1}</td>
                    <td><strong>{t.keterangan}</strong></td>
                    <td><span className={`badge ${t.tipe === 'pemasukan' ? 'badge-success' : 'badge-danger'}`}>{t.kategori}</span></td>
                    <td className="text-right money-cell money-positive">{t.tipe === 'pemasukan' ? formatRp(t.jumlah) : '-'}</td>
                    <td className="text-right money-cell money-negative">{t.tipe === 'pengeluaran' ? formatRp(t.jumlah) : '-'}</td>
                    <td>
                      <div className="action-btns">
                        <button className="btn btn-icon sm btn-secondary" onClick={() => openModal('transaksi', { ...t, jumlah: t.jumlah.toLocaleString('id-ID') })}>✏️</button>
                        <button className="btn btn-icon sm btn-danger" onClick={() => { setConfirmData({ type: 'transaksi', id: t.id, msg: 'Hapus transaksi?' }); setModals({...modals, confirm: true}); }}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="total-row">
            <span className="total-label">Total Saldo Hari Ini</span>
            <span className="total-value" style={{color: selisih >= 0 ? 'var(--accent-green-light)' : 'var(--accent-red-light)'}}>
              {selisih >= 0 ? '+' : '-'}{formatRp(Math.abs(selisih))}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderKeuangan = () => {
    const getSaldo = (bankId) => {
      const dayData = saldoBank[currentDate];
      if (dayData && dayData[bankId] !== undefined) return dayData[bankId];
      const b = bank.find(x => x.id === bankId);
      return b ? (b.saldo || 0) : 0;
    };
    const totalBank = bank.reduce((sum, b) => sum + getSaldo(b.id), 0);

    const sortedPiutang = [...piutang].sort((a, b) => a.lunas === b.lunas ? 0 : a.lunas ? 1 : -1);
    const aktifPiutang = sortedPiutang.filter(p => !p.lunas).reduce((s, p) => s + p.jumlah, 0);
    const lunasPiutang = sortedPiutang.filter(p => p.lunas).reduce((s, p) => s + p.jumlah, 0);

    const sortedHutang = [...hutang].sort((a, b) => a.lunas === b.lunas ? 0 : a.lunas ? 1 : -1);
    const aktifHutang = sortedHutang.filter(h => !h.lunas).reduce((s, h) => s + h.jumlah, 0);
    const lunasHutang = sortedHutang.filter(h => h.lunas).reduce((s, h) => s + h.jumlah, 0);

    const totalStok = stokKendaraan.reduce((s, a) => s + a.nilai, 0);

    // Hitung Total Gabungan
    const totalAsetLikuid = totalBank + totalStok;
    const totalDenganHutang = totalAsetLikuid - aktifHutang;
    const totalDenganPiutang = totalAsetLikuid + aktifPiutang;
    const totalGabungan = totalAsetLikuid - aktifHutang + aktifPiutang;

    const goPrev = () => {
      const d = new Date(currentDate); d.setDate(d.getDate() - 1);
      setCurrentDate(d.toISOString().split('T')[0]);
    };
    const goNext = () => {
      const d = new Date(currentDate); d.setDate(d.getDate() + 1);
      setCurrentDate(d.toISOString().split('T')[0]);
    };

    return (
      <div className="page-section active">
        {/* Date Navigator */}
        <div className="section" style={{marginBottom: '20px'}}>
          <div className="flex items-center justify-between flex-wrap gap-8">
            <h3 className="section-title">📅 Filter Tanggal Laporan</h3>
            <div className="date-nav">
              <button className="btn-icon" onClick={goPrev}>◀</button>
              <div className="date-input-wrapper">
                <input type="date" value={currentDate} onChange={(e) => setCurrentDate(e.target.value)} />
              </div>
              <button className="btn-icon" onClick={goNext}>▶</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setCurrentDate(new Date().toISOString().split('T')[0])}>Hari Ini</button>
            </div>
          </div>
        </div>

        {/* Ringkasan Total */}
        <div className="stats-grid" style={{marginBottom: '30px', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))'}}>
          <div className="stat-card blue">
            <div className="stat-card-top"><span className="stat-label">Total Bank & Stok (Modal)</span></div>
            <div className="stat-value" style={{fontSize:'22px'}}>{formatRp(totalAsetLikuid)}</div>
          </div>
          <div className="stat-card red">
            <div className="stat-card-top"><span className="stat-label">Sisa (Dikurangi Hutang)</span></div>
            <div className="stat-value" style={{fontSize:'22px'}}>{formatRp(totalDenganHutang)}</div>
          </div>
          <div className="stat-card green">
            <div className="stat-card-top"><span className="stat-label">Sisa (Ditambah Piutang)</span></div>
            <div className="stat-value" style={{fontSize:'22px'}}>{formatRp(totalDenganPiutang)}</div>
          </div>
          <div className="stat-card gold">
            <div className="stat-card-top"><span className="stat-label">Total Keseluruhan (Gabungan)</span></div>
            <div className="stat-value" style={{fontSize:'22px'}}>{formatRp(totalGabungan)}</div>
          </div>
        </div>

        {/* Kolom Atas: Bank */}
        <div className="section">
          <div className="section-header">
            <h3 className="section-title">🏦 1. Rekening Bank Anda</h3>
            <button className="btn btn-primary" onClick={() => openModal('bank')}>＋ Tambah Bank</button>
          </div>
          <div className="bank-grid">
            {bank.map(b => (
              <div className="bank-card" key={b.id}>
                <div className="bank-card-header">
                  <div className="bank-name"><span>🏦</span> {b.nama}</div>
                  <div style={{fontSize:'12px', color:'var(--text-tertiary)'}}>{b.noRek || '-'}</div>
                </div>
                <div className="bank-balance">{formatRp(getSaldo(b.id))}</div>
                <div className="bank-actions">
                  <button className="btn btn-secondary btn-sm" style={{flex:1}} onClick={() => openModal('bank', { ...b, saldo: getSaldo(b.id).toLocaleString('id-ID') })}>✏️ Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => { setConfirmData({ type: 'bank', id: b.id, msg: `Hapus bank ${b.nama}?` }); setModals({...modals, confirm: true}); }}>🗑️</button>
                </div>
              </div>
            ))}
          </div>
          <div className="card mt-16"><div className="total-row"><span className="total-label">Total Saldo Bank</span><span className="total-value">{formatRp(totalBank)}</span></div></div>
        </div>

        {/* Kolom Bawah: 3 Kolom (Stok, Hutang, Piutang) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginTop: '40px', alignItems: 'start' }}>
          
          {/* Kolom Kiri: Stok */}
          <div className="section" style={{marginBottom: 0}}>
            <div className="section-header" style={{flexDirection: 'column', alignItems: 'flex-start', gap: '10px'}}>
              <h3 className="section-title" style={{fontSize:'16px'}}>🚗 2. Stok Mobil/Motor</h3>
              <button className="btn btn-primary btn-sm w-full" style={{width:'100%'}} onClick={() => openModal('kendaraan')}>＋ Tambah Stok</button>
            </div>
            <div className="card">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr><th>Kendaraan</th><th className="text-right">Harga</th><th style={{width:'70px'}}></th></tr>
                  </thead>
                  <tbody>
                    {stokKendaraan.length === 0 ? <tr><td colSpan="3" className="text-center text-muted" style={{padding:'20px'}}>Kosong</td></tr> : 
                      stokKendaraan.map(k => (
                        <tr key={k.id}>
                          <td><strong>{k.nama}</strong><br/><span style={{fontSize:'11px', color:'var(--text-tertiary)'}}>{k.deskripsi}</span></td>
                          <td className="text-right money-cell">{formatRp(k.nilai)}</td>
                          <td>
                            <div className="action-btns">
                              <button className="btn btn-icon sm btn-secondary" onClick={() => openModal('kendaraan', { ...k, nilai: k.nilai.toLocaleString('id-ID') })}>✏️</button>
                              <button className="btn btn-icon sm btn-danger" onClick={() => { setConfirmData({ type: 'stokKendaraan', id: k.id, msg: 'Hapus stok?' }); setModals({...modals, confirm: true}); }}>🗑️</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              <div className="total-row" style={{padding: '12px 16px'}}><span className="total-label" style={{fontSize:'12px'}}>Total Stok</span><span className="total-value" style={{fontSize:'14px'}}>{formatRp(totalStok)}</span></div>
            </div>
          </div>

          {/* Kolom Tengah: Hutang */}
          <div className="section" style={{marginBottom: 0}}>
            <div className="section-header" style={{flexDirection: 'column', alignItems: 'flex-start', gap: '10px'}}>
              <h3 className="section-title" style={{fontSize:'16px'}}>📤 3. Hutang</h3>
              <button className="btn btn-primary btn-sm w-full" style={{width:'100%'}} onClick={() => openModal('hutang', { tanggal: currentDate })}>＋ Tambah Hutang</button>
            </div>
            <div className="card">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr><th>Nama / Tgl</th><th className="text-right">Jumlah</th><th style={{width:'70px'}}></th></tr>
                  </thead>
                  <tbody>
                    {sortedHutang.length === 0 ? <tr><td colSpan="3" className="text-center text-muted" style={{padding:'20px'}}>Kosong</td></tr> : 
                      sortedHutang.map(h => (
                        <tr key={h.id} style={{opacity: h.lunas ? 0.5 : 1}}>
                          <td><strong>{h.nama}</strong><br/><span style={{fontSize:'11px', color:'var(--text-tertiary)'}}>{formatDate(h.tanggal)} - <span className="debt-status" onClick={() => toggleHutangStatus(h.id)} style={{color: h.lunas ? 'var(--accent-green-light)' : 'var(--accent-gold-light)', cursor: 'pointer', fontWeight: 'bold'}}>{h.lunas ? 'LUNAS' : 'BELUM'}</span></span></td>
                          <td className="text-right money-cell">{formatRp(h.jumlah)}</td>
                          <td>
                            <div className="action-btns">
                              <button className="btn btn-icon sm btn-secondary" onClick={() => openModal('hutang', { ...h, jumlah: h.jumlah.toLocaleString('id-ID') })}>✏️</button>
                              <button className="btn btn-icon sm btn-danger" onClick={() => { setConfirmData({ type: 'hutang', id: h.id, msg: 'Hapus hutang?' }); setModals({...modals, confirm: true}); }}>🗑️</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              <div className="total-row" style={{padding: '12px 16px'}}><span className="total-label" style={{fontSize:'12px'}}>Hutang Aktif</span><span className="total-value" style={{fontSize:'14px', color: 'var(--accent-red-light)'}}>{formatRp(aktifHutang)}</span></div>
            </div>
          </div>

          {/* Kolom Kanan: Piutang */}
          <div className="section" style={{marginBottom: 0}}>
            <div className="section-header" style={{flexDirection: 'column', alignItems: 'flex-start', gap: '10px'}}>
              <h3 className="section-title" style={{fontSize:'16px'}}>📥 4. Piutang</h3>
              <button className="btn btn-primary btn-sm w-full" style={{width:'100%'}} onClick={() => openModal('piutang', { tanggal: currentDate })}>＋ Tambah Piutang</button>
            </div>
            <div className="card">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr><th>Nama / Tgl</th><th className="text-right">Jumlah</th><th style={{width:'70px'}}></th></tr>
                  </thead>
                  <tbody>
                    {sortedPiutang.length === 0 ? <tr><td colSpan="3" className="text-center text-muted" style={{padding:'20px'}}>Kosong</td></tr> : 
                      sortedPiutang.map(p => (
                        <tr key={p.id} style={{opacity: p.lunas ? 0.5 : 1}}>
                          <td><strong>{p.nama}</strong><br/><span style={{fontSize:'11px', color:'var(--text-tertiary)'}}>{formatDate(p.tanggal)} - <span className="debt-status" onClick={() => togglePiutangStatus(p.id)} style={{color: p.lunas ? 'var(--accent-green-light)' : 'var(--accent-gold-light)', cursor: 'pointer', fontWeight: 'bold'}}>{p.lunas ? 'LUNAS' : 'BELUM'}</span></span></td>
                          <td className="text-right money-cell">{formatRp(p.jumlah)}</td>
                          <td>
                            <div className="action-btns">
                              <button className="btn btn-icon sm btn-secondary" onClick={() => openModal('piutang', { ...p, jumlah: p.jumlah.toLocaleString('id-ID') })}>✏️</button>
                              <button className="btn btn-icon sm btn-danger" onClick={() => { setConfirmData({ type: 'piutang', id: p.id, msg: 'Hapus piutang?' }); setModals({...modals, confirm: true}); }}>🗑️</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              <div className="total-row" style={{padding: '12px 16px'}}><span className="total-label" style={{fontSize:'12px'}}>Piutang Aktif</span><span className="total-value" style={{fontSize:'14px'}}>{formatRp(aktifPiutang)}</span></div>
            </div>
          </div>

        </div>

      </div>
    );
  };

  const renderModalAset = () => {
    const total = aset.reduce((s, a) => s + a.nilai, 0);
    return (
      <div className="page-section active">
        <div className="section">
          <div className="modal-utama-grid">
            <div className="modal-utama-card">
              <div className="modal-utama-label">Modal Utama Patokan</div>
              <div className="modal-utama-value">{formatRp(modalUtama)}</div>
              <div className="mt-8"><button className="btn btn-secondary btn-sm" onClick={() => openModal('editValue', { key: 'modalUtama', amount: modalUtama.toLocaleString('id-ID') })}>✏️ Edit</button></div>
            </div>
            <div className="modal-utama-card">
              <div className="modal-utama-label">Stok Duit Sendiri</div>
              <div className="modal-utama-value">{formatRp(stokDuit)}</div>
              <div className="mt-8"><button className="btn btn-secondary btn-sm" onClick={() => openModal('editValue', { key: 'stokDuit', amount: stokDuit.toLocaleString('id-ID') })}>✏️ Edit</button></div>
            </div>
          </div>
        </div>

        <div className="section">
          <div className="section-header">
            <h3 className="section-title">🏠 Daftar Aset</h3>
            <button className="btn btn-primary" onClick={() => openModal('aset')}>＋ Tambah Aset</button>
          </div>
          <div className="card">
            <div className="card-body">
              {aset.length === 0 ? <div className="text-center text-muted">Belum ada aset terdaftar</div> :
                aset.map(a => (
                  <div className="aset-item" key={a.id}>
                    <div className="aset-info">
                      <div className="aset-name">{a.nama}</div>
                      <div className="aset-desc">{a.deskripsi || '-'}</div>
                    </div>
                    <div className="text-right">
                      <div className="aset-value">{formatRp(a.nilai)}</div>
                      <div className="action-btns mt-8" style={{justifyContent: 'flex-end'}}>
                        <button className="btn btn-icon sm btn-secondary" onClick={() => openModal('aset', { ...a, nilai: a.nilai.toLocaleString('id-ID') })}>✏️</button>
                        <button className="btn btn-icon sm btn-danger" onClick={() => { setConfirmData({ type: 'aset', id: a.id, msg: 'Hapus aset?' }); setModals({...modals, confirm: true}); }}>🗑️</button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
            <div className="total-row"><span className="total-label">Total Nilai Aset</span><span className="total-value">{formatRp(total)}</span></div>
          </div>
        </div>
      </div>
    );
  };



  const titles = {
    'dashboard': { title: 'Dashboard', sub: 'Ringkasan keuangan Anda' },
    'harian': { title: 'Pembukuan Harian', sub: 'Catat pemasukan dan pengeluaran' },
    'keuangan': { title: 'Laporan Keuangan', sub: 'Ringkasan Bank, Piutang, dan Hutang' },
    'modal': { title: 'Modal & Aset', sub: 'Patokan modal utama dan daftar aset' }
  };

  return (
    <div className="app-layout">
      {/* TOASTS */}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>{t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️'}</span> <span>{t.message}</span>
          </div>
        ))}
      </div>

      <div className={`sidebar-overlay ${isSidebarOpen ? 'active' : ''}`} onClick={() => setIsSidebarOpen(false)}></div>

      <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">₿</div>
          <div className="sidebar-title"><h1>Pembukuan</h1><span>Keuangan Pribadi</span></div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section-label">Menu Utama</div>
          <a className={`nav-item ${currentPage === 'dashboard' ? 'active' : ''}`} onClick={() => handleNav('dashboard')}><span className="nav-icon">📊</span> Dashboard</a>
          <a className={`nav-item ${currentPage === 'harian' ? 'active' : ''}`} onClick={() => handleNav('harian')}><span className="nav-icon">📝</span> Pembukuan Harian</a>
          <div className="nav-section-label">Laporan</div>
          <a className={`nav-item ${currentPage === 'keuangan' ? 'active' : ''}`} onClick={() => handleNav('keuangan')}><span className="nav-icon">💼</span> Laporan Keuangan</a>
          <div className="nav-section-label">Aset Utama</div>
          <a className={`nav-item ${currentPage === 'modal' ? 'active' : ''}`} onClick={() => handleNav('modal')}><span className="nav-icon">💰</span> Modal & Aset</a>
        </nav>
      </aside>

      <main className="main-content">
        <div className="page-header">
          <div className="page-header-top">
            <div>
              <button className="mobile-toggle" onClick={() => setIsSidebarOpen(true)}>☰</button>
              <h2 className="page-title">{titles[currentPage].title}</h2>
              <p className="page-subtitle">{titles[currentPage].sub}</p>
            </div>
          </div>
        </div>
        <div className="page-body">
          {currentPage === 'dashboard' && renderDashboard()}
          {currentPage === 'harian' && renderHarian()}
          {currentPage === 'keuangan' && renderKeuangan()}
          {currentPage === 'modal' && renderModalAset()}

        </div>
      </main>

      {/* MODALS */}
      <Modal id="modalTransaksi" isOpen={modals.transaksi} onClose={() => closeModal('transaksi')} title="Transaksi" onSubmit={saveTransaksi}>
        <div className="form-group">
          <label className="form-label">Keterangan</label>
          <input type="text" className="form-input" name="keterangan" value={formData.keterangan || ''} onChange={handleChange} placeholder="Keterangan..." />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Tipe</label>
            <select className="form-select" name="tipe" value={formData.tipe || 'pengeluaran'} onChange={handleChange}>
              <option value="pengeluaran">Pengeluaran</option><option value="pemasukan">Pemasukan</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Jumlah (Rp)</label>
            <input type="text" className="form-input money" name="jumlah" value={formData.jumlah || ''} onChange={handleChange} placeholder="0" />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Kategori</label>
          <select className="form-select" name="kategori" value={formData.kategori || 'umum'} onChange={handleChange}>
            <option value="umum">Umum</option><option value="operasional">Operasional</option><option value="penjualan">Penjualan</option><option value="lainnya">Lainnya</option>
          </select>
        </div>
      </Modal>

      <Modal id="modalBank" isOpen={modals.bank} onClose={() => closeModal('bank')} title="Rekening Bank" onSubmit={saveBank}>
        <div className="form-group">
          <label className="form-label">Nama Bank</label>
          <input type="text" className="form-input" name="nama" value={formData.nama || ''} onChange={handleChange} placeholder="BCA..." />
        </div>
        <div className="form-group">
          <label className="form-label">No Rekening</label>
          <input type="text" className="form-input" name="noRek" value={formData.noRek || ''} onChange={handleChange} />
        </div>
        <div className="form-group">
          <label className="form-label">Saldo (Rp)</label>
          <input type="text" className="form-input money" name="saldo" value={formData.saldo || ''} onChange={handleChange} placeholder="0" />
        </div>
      </Modal>

      <Modal id="modalPiutang" isOpen={modals.piutang} onClose={() => closeModal('piutang')} title="Piutang" onSubmit={savePiutang}>
        <div className="form-group"><label className="form-label">Nama</label><input type="text" className="form-input" name="nama" value={formData.nama || ''} onChange={handleChange} /></div>
        <div className="form-group"><label className="form-label">Jumlah (Rp)</label><input type="text" className="form-input money" name="jumlah" value={formData.jumlah || ''} onChange={handleChange} placeholder="0" /></div>
        <div className="form-group"><label className="form-label">Keterangan</label><input type="text" className="form-input" name="keterangan" value={formData.keterangan || ''} onChange={handleChange} /></div>
        <div className="form-group"><label className="form-label">Tanggal</label><input type="date" className="form-input" name="tanggal" value={formData.tanggal || ''} onChange={handleChange} /></div>
      </Modal>

      <Modal id="modalHutang" isOpen={modals.hutang} onClose={() => closeModal('hutang')} title="Hutang" onSubmit={saveHutang}>
        <div className="form-group"><label className="form-label">Nama</label><input type="text" className="form-input" name="nama" value={formData.nama || ''} onChange={handleChange} /></div>
        <div className="form-group"><label className="form-label">Jumlah (Rp)</label><input type="text" className="form-input money" name="jumlah" value={formData.jumlah || ''} onChange={handleChange} placeholder="0" /></div>
        <div className="form-group"><label className="form-label">Keterangan</label><input type="text" className="form-input" name="keterangan" value={formData.keterangan || ''} onChange={handleChange} /></div>
        <div className="form-group"><label className="form-label">Tanggal</label><input type="date" className="form-input" name="tanggal" value={formData.tanggal || ''} onChange={handleChange} /></div>
      </Modal>

      <Modal id="modalAset" isOpen={modals.aset} onClose={() => closeModal('aset')} title="Aset" onSubmit={saveAset}>
        <div className="form-group"><label className="form-label">Nama Aset</label><input type="text" className="form-input" name="nama" value={formData.nama || ''} onChange={handleChange} /></div>
        <div className="form-group"><label className="form-label">Deskripsi</label><input type="text" className="form-input" name="deskripsi" value={formData.deskripsi || ''} onChange={handleChange} /></div>
        <div className="form-group"><label className="form-label">Nilai (Rp)</label><input type="text" className="form-input money" name="nilai" value={formData.nilai || ''} onChange={handleChange} placeholder="0" /></div>
      </Modal>

      <Modal id="modalKendaraan" isOpen={modals.kendaraan} onClose={() => closeModal('kendaraan')} title="Stok Kendaraan" onSubmit={saveKendaraan}>
        <div className="form-group"><label className="form-label">Nama Kendaraan</label><input type="text" className="form-input" name="nama" value={formData.nama || ''} onChange={handleChange} placeholder="Misal: INNOVA ZENIX" /></div>
        <div className="form-group"><label className="form-label">Plat / Keterangan</label><input type="text" className="form-input" name="deskripsi" value={formData.deskripsi || ''} onChange={handleChange} placeholder="Plat nomor atau detail lainnya" /></div>
        <div className="form-group"><label className="form-label">Harga Beli (Rp)</label><input type="text" className="form-input money" name="nilai" value={formData.nilai || ''} onChange={handleChange} placeholder="0" /></div>
      </Modal>

      <Modal id="modalEditValue" isOpen={modals.editValue} onClose={() => closeModal('editValue')} title="Edit Nilai" onSubmit={saveEditValue}>
        <div className="form-group"><label className="form-label">Jumlah (Rp)</label><input type="text" className="form-input money" name="amount" value={formData.amount || ''} onChange={handleChange} placeholder="0" /></div>
      </Modal>

      <Modal id="modalConfirm" isOpen={modals.confirm} onClose={() => closeModal('confirm')} title="Konfirmasi">
        <p style={{color:'var(--text-secondary)'}}>{confirmData?.msg}</p>
        <div style={{marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px'}}>
          <button className="btn btn-secondary" onClick={() => closeModal('confirm')}>Batal</button>
          <button className="btn btn-danger" onClick={() => deleteItem(confirmData.type, confirmData.id)}>Ya, Hapus</button>
        </div>
      </Modal>

    </div>
  );
}
