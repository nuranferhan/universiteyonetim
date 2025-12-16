document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user || user.type !== 'ogrenci') {
        window.location.href = '/';
        return;
    }

    document.getElementById('userName').textContent = `${user.ad} ${user.soyad}`;

    const toggleBtn = document.getElementById('toggleSidebar');
    const sidebar = document.getElementById('sidebar');
    toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
    });

    document.getElementById('logoutBtn').addEventListener('click', logout);

    const menuLinks = document.querySelectorAll('.menu-list a');
    menuLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = e.target.getAttribute('data-page');
            loadOgrenciPage(page);
            
            menuLinks.forEach(l => l.classList.remove('active'));
            e.target.classList.add('active');
        });
    });

    loadOgrenciPage('dashboard');
});

function formatTime(timeString) {
    if (!timeString) return '-';
    
    if (timeString.includes('T') || timeString.includes('Z')) {
        const date = new Date(timeString);
        const hours = date.getUTCHours().toString().padStart(2, '0');
        const minutes = date.getUTCMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
    }
    
    if (timeString.includes(':')) {
        const parts = timeString.split(':');
        return `${parts[0]}:${parts[1]}`;
    }
    
    return timeString;
}

async function loadOgrenciPage(page) {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    
    switch(page) {
        case 'dashboard':
            await loadOgrenciDashboard();
            break;
        case 'profil':
            await loadOgrenciProfil();
            break;
        case 'derslerim':
            await loadOgrenciDersler();
            break;
        case 'notlar':
            await loadOgrenciNotlar();
            break;
        case 'devamsizlik':
            await loadOgrenciDevamsizlik();
            break;
        case 'ders-kayit':
            await loadDersKayit();
            break;
        case 'program':
            await loadOgrenciProgram();
            break;
	case 'sinavlarim':
    	    await loadOgrenciSinavlar();
            break;
        default:
            contentArea.innerHTML = `
                <div class="data-table-container">
                    <h2>${page.charAt(0).toUpperCase() + page.slice(1)}</h2>
                    <p>Bu sayfa henüz geliştirilme aşamasındadır.</p>
                </div>
            `;
    }
}

async function loadOgrenciDashboard() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    
    const dersler = await apiCall(`/ogrenci/dersler/${user.ogrenci_id}`);
    const notlar = await apiCall(`/ogrenci/notlar/${user.ogrenci_id}`);
    const devamsizlik = await apiCall(`/ogrenci/devamsizlik/${user.ogrenci_id}`);
    const sinavlar = await apiCall(`/ogrenci/sinavlar/${user.ogrenci_id}`);
    
    let toplamKredi = 0;
    if (dersler.success) {
        dersler.data.forEach(d => toplamKredi += d.kredi || 0);
    }
    
    let ortalama = 0;
    if (notlar.success && notlar.data.length > 0) {
        const toplam = notlar.data.reduce((acc, n) => acc + (n.basari_notu || 0), 0);
        ortalama = (toplam / notlar.data.length).toFixed(2);
    }
    
    contentArea.innerHTML = `
        <h1 style="margin-bottom: 30px;">Hoş Geldiniz, ${user.ad} ${user.soyad}!</h1>
        <div class="stats-grid">
            <div class="stat-card blue">
                <h3>Aldığım Dersler</h3>
                <div class="stat-value">${dersler.success ? dersler.data.length : 0}</div>
            </div>
            <div class="stat-card green">
                <h3>Genel Ortalama</h3>
                <div class="stat-value">${ortalama}</div>
            </div>
            <div class="stat-card orange">
                <h3>Devamsızlık</h3>
                <div class="stat-value">${devamsizlik.success ? devamsizlik.data.length : 0}</div>
            </div>
            <div class="stat-card purple">
                <h3>Toplam Kredi</h3>
                <div class="stat-value">${toplamKredi}</div>
            </div>
        </div>
        <div class="data-table-container" style="margin-top: 30px;">
            <h2>Yaklaşan Sınavlar</h2>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Ders</th>
                        <th>Sınav Türü</th>
                        <th>Tarih</th>
                        <th>Süre</th>
                        <th>Yer</th>
                    </tr>
                </thead>
                <tbody>
                    ${sinavlar.success && sinavlar.data.length > 0 ? sinavlar.data.map(s => `
                        <tr>
                            <td>${s.ders_adi}</td>
                            <td>${s.sinav_turu}</td>
                            <td>${new Date(s.sinav_tarihi).toLocaleString('tr-TR')}</td>
                            <td>${s.sinav_suresi} dk</td>
                            <td>${s.sinav_yeri || '-'}</td>
                        </tr>
                    `).join('') : '<tr><td colspan="5" style="text-align: center;">Yaklaşan sınav bulunmuyor.</td></tr>'}
                </tbody>
            </table>
        </div>
    `;
}

async function loadOgrenciProfil() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogrenci/profil/${user.ogrenci_id}`);
    
    if (result.success) {
        const profil = result.data;
        contentArea.innerHTML = `
            <div class="form-container">
                <h2>Profil Bilgileri</h2>
                <div class="form-grid" style="margin-top: 30px;">
                    <div class="form-group">
                        <label>Öğrenci No</label>
                        <input type="text" value="${profil.ogrenci_no}" readonly>
                    </div>
                    <div class="form-group">
                        <label>TC Kimlik No</label>
                        <input type="text" value="${profil.tc_no}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Ad</label>
                        <input type="text" value="${profil.ad}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Soyad</label>
                        <input type="text" value="${profil.soyad}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Email</label>
                        <input type="text" value="${profil.email}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Telefon</label>
                        <input type="text" value="${profil.telefon || '-'}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Bölüm</label>
                        <input type="text" value="${profil.bolum_adi}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Fakülte</label>
                        <input type="text" value="${profil.fakulte}" readonly>
                    </div>
                </div>
            </div>
        `;
    }
}

async function loadOgrenciDersler() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogrenci/dersler/${user.ogrenci_id}`);
    
    if (result.success) {
        let tableHTML = `
            <div class="data-table-container">
                <h2>Aldığım Dersler</h2>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ders Kodu</th>
                            <th>Ders Adı</th>
                            <th>Kredi</th>
                            <th>Öğretim Görevlisi</th>
                            <th>Akademik Yıl</th>
                            <th>Dönem</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        if (result.data.length === 0) {
            tableHTML += `<tr><td colspan="6" style="text-align: center;">Henüz ders kaydınız bulunmamaktadır.</td></tr>`;
        } else {
            result.data.forEach(d => {
                tableHTML += `
                    <tr>
                        <td>${d.ders_kodu}</td>
                        <td>${d.ders_adi}</td>
                        <td>${d.kredi}</td>
                        <td>${d.ogretmen_adi || '-'}</td>
                        <td>${d.akademik_yil}</td>
                        <td>${d.donem}</td>
                    </tr>
                `;
            });
        }
        
        tableHTML += `
                    </tbody>
                </table>
            </div>
        `;
        
        contentArea.innerHTML = tableHTML;
    }
}

// Bütünleme notu dahil edilmiş not görüntüleme
async function loadOgrenciNotlar() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogrenci/notlar/${user.ogrenci_id}`);
    
    if (result.success) {
        let tableHTML = `
            <div class="data-table-container">
                <h2>Notlarım</h2>
                <div class="alert-info" style="background: #e3f2fd; padding: 12px; border-radius: 6px; margin-bottom: 20px; border-left: 4px solid #2196F3;">
                    <strong>Not Sistemi:</strong> Final notu 30'dan düşükse Bütünleme sınavına girebilirsiniz. 
                    Başarı notunuz Vize ve Bütünleme notunuzun ortalamasından hesaplanır.
                </div>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ders Kodu</th>
                            <th>Ders Adı</th>
                            <th>Vize</th>
                            <th>Final</th>
                            <th>Bütünleme</th>
                            <th>Başarı Notu</th>
                            <th>Harf Notu</th>
                            <th>Durum</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        if (result.data.length === 0) {
            tableHTML += `<tr><td colspan="8" style="text-align: center;">Henüz notunuz girilmemiştir.</td></tr>`;
        } else {
            result.data.forEach(n => {
                const hakaButunleme = n.final_notu && n.final_notu < 30;
                const butunlemeGirildi = n.butunleme_notu !== null && n.butunleme_notu !== undefined;
                const gectimi = n.harf_notu && !['FF', 'FD'].includes(n.harf_notu);
                
                let durumHTML = '';
                if (gectimi) {
                    durumHTML = '<span style="color: green; font-weight: bold;">✓ Geçti</span>';
                } else if (hakaButunleme && !butunlemeGirildi) {
                    durumHTML = '<span style="color: orange; font-weight: bold;">⚠ Bütünleme Hakkı</span>';
                } else if (butunlemeGirildi && !gectimi) {
                    durumHTML = '<span style="color: red; font-weight: bold;">✗ Kaldı</span>';
                } else if (!gectimi) {
                    durumHTML = '<span style="color: red; font-weight: bold;">✗ Kaldı</span>';
                }
                
                tableHTML += `
                    <tr>
                        <td>${n.ders_kodu}</td>
                        <td>${n.ders_adi}</td>
                        <td>${n.vize_notu !== null ? n.vize_notu : '-'}</td>
                        <td ${hakaButunleme ? 'style="color: red; font-weight: bold;"' : ''}>${n.final_notu !== null ? n.final_notu : '-'}</td>
                        <td ${butunlemeGirildi ? 'style="background: #fff3cd; font-weight: bold;"' : ''}>${butunlemeGirildi ? n.butunleme_notu : (hakaButunleme ? '<span style="color: orange;">Girilmedi</span>' : '-')}</td>
                        <td><strong>${n.basari_notu !== null ? n.basari_notu.toFixed(2) : '-'}</strong></td>
                        <td><strong style="font-size: 1.1em;">${n.harf_notu || '-'}</strong></td>
                        <td>${durumHTML}</td>
                    </tr>
                `;
            });
        }
        
        tableHTML += `
                    </tbody>
                </table>
                <div style="margin-top: 20px; padding: 15px; background: #f5f5f5; border-radius: 8px;">
                    <strong>Harf Notu Karşılıkları:</strong><br>
                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 10px;">
                        <div>AA: 90-100</div>
                        <div>BA: 85-89</div>
                        <div>BB: 80-84</div>
                        <div>CB: 75-79</div>
                        <div>CC: 70-74</div>
                        <div>DC: 65-69</div>
                        <div>DD: 60-64</div>
                        <div>FD: 50-59</div>
                        <div>FF: 0-49</div>
                    </div>
                    <div style="margin-top: 10px; color: #666;">
                        <strong>Geçme Notu:</strong> DD ve üzeri
                    </div>
                </div>
            </div>
        `;
        
        contentArea.innerHTML = tableHTML;
    }
}

async function loadOgrenciDevamsizlik() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogrenci/devamsizlik/${user.ogrenci_id}`);
    
    if (result.success) {
        let tableHTML = `
            <div class="data-table-container">
                <h2>Devamsızlık Durumu</h2>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ders Kodu</th>
                            <th>Ders Adı</th>
                            <th>Tarih</th>
                            <th>Akademik Yıl</th>
                            <th>Dönem</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        if (result.data.length === 0) {
            tableHTML += `<tr><td colspan="5" style="text-align: center;">Devamsızlık kaydınız bulunmamaktadır.</td></tr>`;
        } else {
            result.data.forEach(d => {
                const tarih = new Date(d.devamsizlik_tarihi).toLocaleDateString('tr-TR');
                tableHTML += `
                    <tr>
                        <td>${d.ders_kodu}</td>
                        <td>${d.ders_adi}</td>
                        <td>${tarih}</td>
                        <td>${d.akademik_yil}</td>
                        <td>${d.donem}</td>
                    </tr>
                `;
            });
        }
        
        tableHTML += `
                    </tbody>
                </table>
            </div>
        `;
        
        contentArea.innerHTML = tableHTML;
    }
}

async function loadDersKayit() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogrenci/mevcut-dersler/${user.ogrenci_id}`);
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <h2>Ders Kayıt</h2>
                <p style="margin-bottom: 20px;">Kayıt olmak istediğiniz dersleri seçiniz.</p>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ders Kodu</th>
                            <th>Ders Adı</th>
                            <th>Kredi</th>
                            <th>Öğretim Görevlisi</th>
                            <th>Durum</th>
                            <th>İşlem</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        result.data.forEach(d => {
            const kayitli = d.kayitli;
            html += `
                <tr>
                    <td>${d.ders_kodu}</td>
                    <td>${d.ders_adi}</td>
                    <td>${d.kredi}</td>
                    <td>${d.ogretmen_adi || '-'}</td>
                    <td>${kayitli ? '<span style="color: green;">✓ Kayıtlı</span>' : '<span style="color: orange;">Kayıt Dışı</span>'}</td>
                    <td>
                        ${kayitli ? 
                            `<button class="btn-delete" onclick="derstenCikis(${d.ders_id})">Dersten Çık</button>` : 
                            `<button class="btn-success" onclick="derseKayit(${d.ders_id})">Kayıt Ol</button>`
                        }
                    </td>
                </tr>
            `;
        });
        
        html += `
                    </tbody>
                </table>
            </div>
        `;
        
        contentArea.innerHTML = html;
    }
}

async function derseKayit(dersId) {
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall('/ogrenci/ders-kayit', 'POST', {
        ogrenci_id: user.ogrenci_id,
        ders_id: dersId
    });
    
    if (result.success) {
        showNotification('Derse başarıyla kayıt oldunuz!');
        loadDersKayit();
    } else {
        showNotification(result.message, 'error');
    }
}

async function derstenCikis(dersId) {
    if (confirm('Bu dersten çıkmak istediğinizden emin misiniz?')) {
        const user = JSON.parse(localStorage.getItem('user'));
        const result = await apiCall(`/ogrenci/ders-kayit/${user.ogrenci_id}/${dersId}`, 'DELETE');
        
        if (result.success) {
            showNotification('Dersten çıkış yapıldı!');
            loadDersKayit();
        } else {
            showNotification(result.message, 'error');
        }
    }
}

async function loadOgrenciProgram() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogrenci/program/${user.ogrenci_id}`);
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <h2>Haftalık Ders Programı</h2>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Gün</th>
                            <th>Saat</th>
                            <th>Ders</th>
                            <th>Öğretim Görevlisi</th>
                            <th>Derslik</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        if (result.data.length === 0) {
            html += `<tr><td colspan="5" style="text-align: center;">Ders programınız bulunmamaktadır.</td></tr>`;
        } else {
            result.data.forEach(p => {
                html += `
                    <tr>
                        <td>${p.gun}</td>
                        <td>${formatTime(p.baslangic_saati)} - ${formatTime(p.bitis_saati)}</td>
                        <td>${p.ders_adi}</td>
                        <td>${p.ogretmen_adi}</td>
                        <td>${p.derslik}</td>
                    </tr>
                `;
            });
        }
        
        html += `
                    </tbody>
                </table>
            </div>
        `;
        
        contentArea.innerHTML = html;
    }
}
async function loadOgrenciSinavlar() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogrenci/tum-sinavlar/${user.ogrenci_id}`);
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <h2>Sınav Takvimim</h2>
                <p style="margin-bottom: 20px; color: #666;">Kayıtlı olduğunuz derslerin sınav bilgileri</p>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ders Kodu</th>
                            <th>Ders Adı</th>
                            <th>Sınav Türü</th>
                            <th>Tarih ve Saat</th>
                            <th>Süre</th>
                            <th>Yer</th>
                            <th>Dönem</th>
                            <th>Durum</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        if (result.data.length === 0) {
            html += `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px; color: #999;">
                        <div style="font-size: 48px; margin-bottom: 10px;"></div>
                        <div style="font-size: 16px;">Henüz sınav bilgisi bulunmamaktadır.</div>
                        <div style="font-size: 14px; margin-top: 5px;">Kayıtlı olduğunuz dersler için admin tarafından sınav eklendiğinde burada görünecektir.</div>
                    </td>
                </tr>
            `;
        } else {
            // Sınavları tarihe göre grupla
            const now = new Date();
            const gelecekSinavlar = result.data.filter(s => new Date(s.sinav_tarihi) >= now);
            const gecmisSinavlar = result.data.filter(s => new Date(s.sinav_tarihi) < now);
            
            // Gelecek sınavlar
            if (gelecekSinavlar.length > 0) {
                html += `<tr style="background: #E8F5E9;"><td colspan="8" style="font-weight: bold; padding: 10px;">Yaklaşan Sınavlarım (${gelecekSinavlar.length})</td></tr>`;
                gelecekSinavlar.forEach(s => {
                    const tarih = new Date(s.sinav_tarihi);
                    const formatliTarih = tarih.toLocaleString('tr-TR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    });
                    
                    // Sınava kalan gün hesapla
                    const kalanGun = Math.ceil((tarih - now) / (1000 * 60 * 60 * 24));
                    let durumHTML = '';
                    let rowStyle = 'background: #f9fff9;';
                    
                    if (kalanGun <= 3) {
                        durumHTML = `<span style="background: #F44336; color: white; padding: 4px 12px; border-radius: 12px; font-weight: bold;">${kalanGun} gün kaldı!</span>`;
                        rowStyle = 'background: #FFEBEE;';
                    } else if (kalanGun <= 7) {
                        durumHTML = `<span style="background: #FF9800; color: white; padding: 4px 12px; border-radius: 12px; font-weight: bold;">${kalanGun} gün kaldı</span>`;
                        rowStyle = 'background: #FFF3E0;';
                    } else {
                        durumHTML = `<span style="background: #4CAF50; color: white; padding: 4px 12px; border-radius: 12px;">${kalanGun} gün kaldı</span>`;
                    }
                    
                    // Sınav türüne göre renk
                    let sinavRenk = '#2196F3';
                    if (s.sinav_turu === 'Vize') sinavRenk = '#FF9800';
                    if (s.sinav_turu === 'Final') sinavRenk = '#F44336';
                    if (s.sinav_turu === 'Bütünleme') sinavRenk = '#9C27B0';
                    
                    html += `
                        <tr style="${rowStyle}">
                            <td><strong>${s.ders_kodu}</strong></td>
                            <td>${s.ders_adi}</td>
                            <td><span style="background: ${sinavRenk}; color: white; padding: 4px 12px; border-radius: 12px; font-weight: bold; font-size: 0.85em;">${s.sinav_turu}</span></td>
                            <td><strong>${formatliTarih}</strong></td>
                            <td>${s.sinav_suresi || '-'} dk</td>
                            <td>${s.sinav_yeri || '-'}</td>
                            <td>${s.akademik_yil} ${s.donem}</td>
                            <td>${durumHTML}</td>
                        </tr>
                    `;
                });
            }
            
            // Geçmiş sınavlar
            if (gecmisSinavlar.length > 0) {
                html += `<tr style="background: #F5F5F5;"><td colspan="8" style="font-weight: bold; padding: 10px;">Geçmiş Sınavlar (${gecmisSinavlar.length})</td></tr>`;
                gecmisSinavlar.forEach(s => {
                    const tarih = new Date(s.sinav_tarihi);
                    const formatliTarih = tarih.toLocaleString('tr-TR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    });
                    
                    let sinavRenk = '#2196F3';
                    if (s.sinav_turu === 'Vize') sinavRenk = '#FF9800';
                    if (s.sinav_turu === 'Final') sinavRenk = '#F44336';
                    if (s.sinav_turu === 'Bütünleme') sinavRenk = '#9C27B0';
                    
                    html += `
                        <tr style="opacity: 0.6;">
                            <td>${s.ders_kodu}</td>
                            <td>${s.ders_adi}</td>
                            <td><span style="background: ${sinavRenk}; color: white; padding: 4px 12px; border-radius: 12px; font-weight: bold; font-size: 0.85em;">${s.sinav_turu}</span></td>
                            <td>${formatliTarih}</td>
                            <td>${s.sinav_suresi || '-'} dk</td>
                            <td>${s.sinav_yeri || '-'}</td>
                            <td>${s.akademik_yil} ${s.donem}</td>
                            <td><span style="color: #999;">✓ Tamamlandı</span></td>
                        </tr>
                    `;
                });
            }
        }
        
        html += `
                    </tbody>
                </table>
                
                <div style="margin-top: 20px; padding: 15px; background: #E3F2FD; border-radius: 8px; border-left: 4px solid #2196F3;">
                    <strong>Bilgi:</strong> Sınav takviminiz, kayıtlı olduğunuz derslere göre otomatik güncellenir. 
                    Admin tarafından yeni sınav eklendiğinde burada otomatik olarak görünecektir.
                </div>
            </div>
        `;
        
        contentArea.innerHTML = html;
    }
}