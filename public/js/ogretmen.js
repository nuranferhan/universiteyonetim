document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user || user.type !== 'ogretmen') {
        window.location.href = '/';
        return;
    }

    document.getElementById('userName').textContent = `${user.unvan} ${user.ad} ${user.soyad}`;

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
            loadOgretmenPage(page);
            
            menuLinks.forEach(l => l.classList.remove('active'));
            e.target.classList.add('active');
        });
    });

    loadOgretmenPage('dashboard');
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

async function loadOgretmenPage(page) {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    
    switch(page) {
        case 'dashboard':
            await loadOgretmenDashboard();
            break;
        case 'profil':
            await loadOgretmenProfil();
            break;
        case 'derslerim':
            await loadOgretmenDersler();
            break;
        case 'ogrenci-listesi':
            await loadOgrenciListesi();
            break;
        case 'not-girisi':
            await loadNotGirisi();
            break;
        case 'devamsizlik-takip':
            await loadDevamsizlikTakip();
            break;
        case 'program':
            await loadOgretmenProgram();
            break;
	case 'sinavlarim':
   	    await loadOgretmenSinavlar();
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

async function loadOgretmenDashboard() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    
    const stats = await apiCall(`/ogretmen/dashboard-stats/${user.ogretmen_id}`);
    
    let dersSayisi = 0;
    let toplamOgrenci = 0;
    let bekleyenIslem = 0;
    let tamamlanan = 0;
    
    if (stats.success) {
        dersSayisi = stats.data.ders_sayisi || 0;
        toplamOgrenci = stats.data.toplam_ogrenci || 0;
        bekleyenIslem = stats.data.bekleyen_islem || 0;
        tamamlanan = stats.data.tamamlanan || 0;
    }
    
    contentArea.innerHTML = `
        <h1 style="margin-bottom: 30px;">Hoş Geldiniz, ${user.unvan} ${user.ad} ${user.soyad}!</h1>
        <div class="stats-grid">
            <div class="stat-card blue">
                <h3>Verdiğim Dersler</h3>
                <div class="stat-value">${dersSayisi}</div>
            </div>
            <div class="stat-card green">
                <h3>Toplam Öğrenci</h3>
                <div class="stat-value">${toplamOgrenci}</div>
            </div>
            <div class="stat-card orange">
                <h3>Bekleyen İşlemler</h3>
                <div class="stat-value">${bekleyenIslem}</div>
            </div>
            <div class="stat-card purple">
                <h3>Tamamlanan</h3>
                <div class="stat-value">${tamamlanan}</div>
            </div>
        </div>
    `;
}

async function loadOgretmenProfil() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogretmen/profil/${user.ogretmen_id}`);
    
    if (result.success) {
        const profil = result.data;
        contentArea.innerHTML = `
            <div class="form-container">
                <h2>Profil Bilgileri</h2>
                <div class="form-grid" style="margin-top: 30px;">
                    <div class="form-group">
                        <label>Ad</label>
                        <input type="text" value="${profil.ad}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Soyad</label>
                        <input type="text" value="${profil.soyad}" readonly>
                    </div>
                    <div class="form-group">
                        <label>Unvan</label>
                        <input type="text" value="${profil.unvan}" readonly>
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
                        <label>Ofis No</label>
                        <input type="text" value="${profil.ofis_no || '-'}" readonly>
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

async function loadOgretmenDersler() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogretmen/dersler/${user.ogretmen_id}`);
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <h2>Verdiğim Dersler</h2>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ders Kodu</th>
                            <th>Ders Adı</th>
                            <th>Kredi</th>
                            <th>Öğrenci Sayısı</th>
                            <th>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        if (result.data.length === 0) {
            html += `<tr><td colspan="5" style="text-align: center;">Atanmış ders bulunmamaktadır.</td></tr>`;
        } else {
            result.data.forEach(d => {
                html += `
                    <tr>
                        <td>${d.ders_kodu}</td>
                        <td>${d.ders_adi}</td>
                        <td>${d.kredi}</td>
                        <td>${d.ogrenci_sayisi || 0}</td>
                        <td>
                            <button class="btn-primary" onclick="gotoOgrenciListesi(${d.ders_id})">Öğrenciler</button>
                        </td>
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

function gotoOgrenciListesi(dersId) {
    localStorage.setItem('selectedDersId', dersId);
    loadOgrenciListesi();
}

async function loadOgrenciListesi() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const dersId = localStorage.getItem('selectedDersId');
    
    if (!dersId) {
        const dersler = await apiCall(`/ogretmen/dersler/${user.ogretmen_id}`);
        if (dersler.success && dersler.data.length > 0) {
            localStorage.setItem('selectedDersId', dersler.data[0].ders_id);
            loadOgrenciListesi();
            return;
        }
    }
    
    const result = await apiCall(`/ogretmen/ders-ogrenciler/${dersId}`);
    const dersler = await apiCall(`/ogretmen/dersler/${user.ogretmen_id}`);
    
    let dersOptions = '';
    if (dersler.success) {
        dersler.data.forEach(d => {
            dersOptions += `<option value="${d.ders_id}" ${d.ders_id == dersId ? 'selected' : ''}>${d.ders_kodu} - ${d.ders_adi}</option>`;
        });
    }
    
    let html = `
        <div class="data-table-container">
            <div class="table-header">
                <h2>Öğrenci Listesi</h2>
                <select onchange="changeDers(this.value)" style="padding: 8px; border-radius: 5px;">
                    ${dersOptions}
                </select>
            </div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Öğrenci No</th>
                        <th>Ad Soyad</th>
                        <th>Email</th>
                        <th>Bölüm</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    if (result.success && result.data.length > 0) {
        result.data.forEach(o => {
            html += `
                <tr>
                    <td>${o.ogrenci_no}</td>
                    <td>${o.ad} ${o.soyad}</td>
                    <td>${o.email}</td>
                    <td>${o.bolum_adi || '-'}</td>
                </tr>
            `;
        });
    } else {
        html += `<tr><td colspan="4" style="text-align: center;">Bu derse kayıtlı öğrenci bulunmamaktadır.</td></tr>`;
    }
    
    html += `
                </tbody>
            </table>
        </div>
    `;
    
    contentArea.innerHTML = html;
}

function changeDers(dersId) {
    localStorage.setItem('selectedDersId', dersId);
    loadOgrenciListesi();
}

async function loadNotGirisi() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const dersler = await apiCall(`/ogretmen/dersler/${user.ogretmen_id}`);
    
    let dersOptions = '';
    if (dersler.success) {
        dersler.data.forEach(d => {
            dersOptions += `<option value="${d.ders_id}">${d.ders_kodu} - ${d.ders_adi}</option>`;
        });
    }
    
    const html = `
        <div class="form-container">
            <h2>Not Girişi</h2>
            <div class="alert-info" style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin-top: 20px; border-left: 4px solid #2196F3;">
                <strong>Not Sistemi:</strong><br>
                • Sadece <strong>Vize</strong>, <strong>Final</strong> ve gerekirse <strong>Bütünleme</strong> notu giriniz.<br>
                • Final notu <strong>30'dan düşükse</strong> bütünleme notu girmeniz zorunludur.<br>
                • <strong>Başarı Notu</strong> ve <strong>Harf Notu</strong> sistem tarafından otomatik hesaplanacaktır.
            </div>
            <div class="form-group" style="margin-top: 20px;">
                <label>Ders Seçiniz *</label>
                <select id="select_ders" onchange="loadOgrenciNotListesi(this.value)" required>
                    <option value="">Seçiniz</option>
                    ${dersOptions}
                </select>
            </div>
            <div id="notListesiArea"></div>
        </div>
    `;
    contentArea.innerHTML = html;
}

// Final değiştiğinde bütünleme alanını kontrol et
function checkFinalForButunleme(ogrenciId) {
    const finalInput = document.getElementById(`final_${ogrenciId}`);
    const butunlemeRow = document.getElementById(`butunleme_row_${ogrenciId}`);
    const butunlemeInput = document.getElementById(`butunleme_${ogrenciId}`);
    
    if (finalInput && butunlemeRow) {
        const finalNotu = parseFloat(finalInput.value);
        
        if (finalNotu < 30 && !isNaN(finalNotu)) {
            butunlemeRow.style.display = 'table-cell';
            butunlemeInput.required = true;
            butunlemeRow.style.background = '#fff3cd';
        } else {
            butunlemeRow.style.display = 'none';
            butunlemeInput.required = false;
            butunlemeInput.value = '';
        }
    }
}

async function loadOgrenciNotListesi(dersId) {
    if (!dersId) return;
    const user = JSON.parse(localStorage.getItem('user'));
    const ogrenciler = await apiCall(`/ogretmen/ders-ogrenciler/${dersId}`);
    const mevcutNotlar = await apiCall(`/ogretmen/notlar/${dersId}`);

    let notMap = {};
    if (mevcutNotlar.success) {
        mevcutNotlar.data.forEach(n => {
            notMap[n.ogrenci_id] = n;
        });
    }

    let html = `
        <div style="margin-top: 30px;">
            <h3>Öğrenci Not Listesi</h3>
            <table class="data-table" style="margin-top: 20px;">
                <thead>
                    <tr>
                        <th>Öğrenci No</th>
                        <th>Ad Soyad</th>
                        <th>Vize *</th>
                        <th>Final *</th>
                        <th>Bütünleme</th>
                        <th>Başarı Notu</th>
                        <th>Harf Notu</th>
                        <th>Durum</th>
                        <th>İşlem</th>
                    </tr>
                </thead>
                <tbody>
    `;

    if (ogrenciler.success && ogrenciler.data.length > 0) {
        ogrenciler.data.forEach(o => {
            const not = notMap[o.ogrenci_id] || {};
            const showButunleme = not.final_notu && not.final_notu < 30;
            const gectimi = not.harf_notu && !['FF', 'FD'].includes(not.harf_notu);
            
            // Durum belirleme
            let durumHTML = '-';
            if (not.basari_notu !== null && not.basari_notu !== undefined) {
                if (gectimi) {
                    durumHTML = '<span style="color: green; font-weight: bold;">✓ Geçti</span>';
                } else if (showButunleme && !not.butunleme_notu) {
                    durumHTML = '<span style="color: orange; font-weight: bold;">⚠ Bütünleme Hakkı</span>';
                } else {
                    durumHTML = '<span style="color: red; font-weight: bold;">✗ Kaldı</span>';
                }
            }
            
            html += `
                <tr>
                    <td>${o.ogrenci_no}</td>
                    <td>${o.ad} ${o.soyad}</td>
                    <td>
                        <input type="number" 
                               id="vize_${o.ogrenci_id}" 
                               value="${not.vize_notu !== null && not.vize_notu !== undefined ? not.vize_notu : ''}" 
                               min="0" max="100" 
                               step="0.01"
                               style="width: 80px; padding: 5px;" 
                               required>
                    </td>
                    <td>
                        <input type="number" 
                               id="final_${o.ogrenci_id}" 
                               value="${not.final_notu !== null && not.final_notu !== undefined ? not.final_notu : ''}" 
                               min="0" max="100" 
                               step="0.01"
                               style="width: 80px; padding: 5px;" 
                               onchange="checkFinalForButunleme(${o.ogrenci_id})"
                               required>
                    </td>
                    <td id="butunleme_row_${o.ogrenci_id}" style="display: ${showButunleme ? 'table-cell' : 'none'}; ${showButunleme ? 'background: #fff3cd;' : ''}">
                        <input type="number" 
                               id="butunleme_${o.ogrenci_id}" 
                               value="${not.butunleme_notu !== null && not.butunleme_notu !== undefined ? not.butunleme_notu : ''}" 
                               min="0" max="100" 
                               step="0.01"
                               style="width: 80px; padding: 5px;">
                        ${showButunleme ? '<br><small style="color: #856404;">⚠ Gerekli</small>' : ''}
                    </td>
                    <td>
                        <input type="text" 
                               id="basari_display_${o.ogrenci_id}"
                               value="${not.basari_notu !== null && not.basari_notu !== undefined ? not.basari_notu.toFixed(2) : '-'}" 
                               style="width: 80px; padding: 5px; background: #e8f5e9; font-weight: bold; text-align: center;" 
                               readonly 
                               title="Otomatik hesaplanır">
                    </td>
                    <td>
                        <input type="text" 
                               id="harf_display_${o.ogrenci_id}"
                               value="${not.harf_notu || '-'}" 
                               style="width: 60px; padding: 5px; background: #e3f2fd; font-weight: bold; text-align: center; font-size: 1.1em;" 
                               readonly 
                               title="Otomatik hesaplanır">
                    </td>
                    <td>${durumHTML}</td>
                    <td>
                        <button class="btn-success" onclick="saveNot(${dersId}, ${o.ogrenci_id})">Kaydet</button>
                    </td>
                </tr>
            `;
        });
    } else {
        html += `<tr><td colspan="9" style="text-align: center;">Bu derse kayıtlı öğrenci bulunmamaktadır.</td></tr>`;
    }

    html += `
                </tbody>
            </table>
            <div style="margin-top: 20px; padding: 15px; background: #f5f5f5; border-radius: 8px;">
                <strong>Not Hesaplama Kuralları:</strong><br>
                • <strong>Normal Durum:</strong> Başarı Notu = (Vize × 0.4) + (Final × 0.6)<br>
                • <strong>Final < 30:</strong> Başarı Notu = (Vize × 0.4) + (Bütünleme × 0.6)<br>
                • <strong>Harf Notu:</strong> AA(90+), BA(85+), BB(80+), CB(75+), CC(70+), DC(65+), DD(60+), FD(50+), FF(50-)
            </div>
        </div>
    `;

    document.getElementById('notListesiArea').innerHTML = html;
}

async function saveNot(dersId, ogrenciId) {
    const user = JSON.parse(localStorage.getItem('user'));
    const vize = document.getElementById(`vize_${ogrenciId}`).value;
    const final = document.getElementById(`final_${ogrenciId}`).value;
    const butunleme = document.getElementById(`butunleme_${ogrenciId}`).value;
    
    // Validasyon
    if (!vize || !final) {
        showNotification('Vize ve Final notu girilmelidir!', 'error');
        return;
    }
    
    if (parseFloat(final) < 30 && !butunleme) {
        showNotification('Final notu 30\'dan düşük olduğu için bütünleme notu girilmelidir!', 'error');
        return;
    }
    
    const data = {
        ders_id: dersId,
        ogrenci_id: ogrenciId,
        ogretmen_id: user.ogretmen_id,
        vize_notu: vize,
        final_notu: final,
        butunleme_notu: butunleme || null,
        akademik_yil: '2024-2025',
        donem: 'Güz'
    };

    const result = await apiCall('/ogretmen/not-gir', 'POST', data);
    if (result.success) {
        showNotification('✓ ' + result.message);
        
        // Sayfayı yenilemeden sadece bu öğrencinin notlarını güncelle
        setTimeout(async () => {
            // Güncellenmiş notları getir
            const updatedNot = await apiCall(`/ogretmen/notlar/${dersId}`);
            if (updatedNot.success) {
                const ogrenciNotu = updatedNot.data.find(n => n.ogrenci_id === ogrenciId);
                if (ogrenciNotu) {
                    // Başarı notunu güncelle
                    const basariDisplay = document.getElementById(`basari_display_${ogrenciId}`);
                    if (basariDisplay && ogrenciNotu.basari_notu !== null) {
                        basariDisplay.value = ogrenciNotu.basari_notu.toFixed(2);
                        basariDisplay.style.animation = 'highlight 0.5s';
                    }
                    
                    // Harf notunu güncelle
                    const harfDisplay = document.getElementById(`harf_display_${ogrenciId}`);
                    if (harfDisplay && ogrenciNotu.harf_notu) {
                        harfDisplay.value = ogrenciNotu.harf_notu;
                        harfDisplay.style.animation = 'highlight 0.5s';
                    }
                }
            }
        }, 500);
    } else {
        showNotification(result.message, 'error');
    }
}

async function loadDevamsizlikTakip() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const dersler = await apiCall(`/ogretmen/dersler/${user.ogretmen_id}`);
    
    let dersOptions = '';
    if (dersler.success) {
        dersler.data.forEach(d => {
            dersOptions += `<option value="${d.ders_id}">${d.ders_kodu} - ${d.ders_adi}</option>`;
        });
    }

    const html = `
        <div class="form-container">
            <h2>Devamsızlık Takip</h2>
            <div class="form-group" style="margin-top: 20px;">
                <label>Ders Seçiniz *</label>
                <select id="select_ders_dev" onchange="loadDevamsizlikListesi(this.value)" required>
                    <option value="">Seçiniz</option>
                    ${dersOptions}
                </select>
            </div>
            <div id="devamsizlikListesiArea"></div>
        </div>
    `;

    contentArea.innerHTML = html;
}

async function loadDevamsizlikListesi(dersId) {
    if (!dersId) return;
    const ogrenciler = await apiCall(`/ogretmen/ders-ogrenciler/${dersId}`);

    let html = `
        <div style="margin-top: 30px;">
            <h3>Öğrenci Devamsızlık Listesi</h3>
            <table class="data-table" style="margin-top: 20px;">
                <thead>
                    <tr>
                        <th>Öğrenci No</th>
                        <th>Ad Soyad</th>
                        <th>Tarih</th>
                        <th>İşlem</th>
                    </tr>
                </thead>
                <tbody>
    `;

    if (ogrenciler.success && ogrenciler.data.length > 0) {
        ogrenciler.data.forEach(o => {
            html += `
                <tr>
                    <td>${o.ogrenci_no}</td>
                    <td>${o.ad} ${o.soyad}</td>
                    <td><input type="date" id="tarih_${o.ogrenci_id}" style="padding: 5px;"></td>
                    <td>
                        <button class="btn-primary" onclick="saveDevamsizlik(${dersId}, ${o.ogrenci_id})">Devamsızlık Ekle</button>
                    </td>
                </tr>
            `;
        });
    } else {
        html += `<tr><td colspan="4" style="text-align: center;">Bu derse kayıtlı öğrenci bulunmamaktadır.</td></tr>`;
    }

    html += `
                </tbody>
            </table>
        </div>
    `;

    document.getElementById('devamsizlikListesiArea').innerHTML = html;
}

async function saveDevamsizlik(dersId, ogrenciId) {
    const tarih = document.getElementById(`tarih_${ogrenciId}`).value;
    if (!tarih) {
        showNotification('Tarih seçmelisiniz!', 'error');
        return;
    }

    const data = {
        ders_id: dersId,
        ogrenci_id: ogrenciId,
        devamsizlik_tarihi: tarih,
        akademik_yil: '2024-2025',
        donem: 'Güz'
    };

    const result = await apiCall('/ogretmen/devamsizlik-ekle', 'POST', data);
    if (result.success) {
        showNotification('Devamsızlık kaydedildi!');
        document.getElementById(`tarih_${ogrenciId}`).value = '';
    } else {
        showNotification(result.message, 'error');
    }
}

async function loadOgretmenProgram() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogretmen/program/${user.ogretmen_id}`);
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <h2>Ders Programım</h2>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Gün</th>
                            <th>Saat</th>
                            <th>Ders</th>
                            <th>Derslik</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        if (result.data.length === 0) {
            html += `<tr><td colspan="4" style="text-align: center;">Ders programınız bulunmamaktadır.</td></tr>`;
        } else {
            result.data.forEach(p => {
                html += `
                    <tr>
                        <td>${p.gun}</td>
                        <td>${formatTime(p.baslangic_saati)} - ${formatTime(p.bitis_saati)}</td>
                        <td>${p.ders_adi}</td>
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
async function loadOgretmenSinavlar() {
    const contentArea = document.getElementById('contentArea');
    const user = JSON.parse(localStorage.getItem('user'));
    const result = await apiCall(`/ogretmen/sinavlar/${user.ogretmen_id}`);
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <h2>Sınav Takvimi</h2>
                <p style="margin-bottom: 20px; color: #666;">Admin tarafından eklenen sınav bilgileriniz</p>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ders Kodu</th>
                            <th>Ders Adı</th>
                            <th>Sınav Türü</th>
                            <th>Tarih ve Saat</th>
                            <th>Süre</th>
                            <th>Yer</th>
                            <th>Öğrenci Sayısı</th>
                            <th>Dönem</th>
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
                        <div style="font-size: 14px; margin-top: 5px;">Admin tarafından sınav eklendiğinde burada görünecektir.</div>
                    </td>
                </tr>
            `;
        } else {
            // Sınavları tarihe göre grupla (geçmiş ve gelecek)
            const now = new Date();
            const gelecekSinavlar = result.data.filter(s => new Date(s.sinav_tarihi) >= now);
            const gecmisSinavlar = result.data.filter(s => new Date(s.sinav_tarihi) < now);
            
            // Gelecek sınavlar
            if (gelecekSinavlar.length > 0) {
                html += `<tr style="background: #e8f5e9;"><td colspan="8" style="font-weight: bold; padding: 10px;">Yaklaşan Sınavlar (${gelecekSinavlar.length})</td></tr>`;
                gelecekSinavlar.forEach(s => {
                    const tarih = new Date(s.sinav_tarihi);
                    const formatliTarih = tarih.toLocaleString('tr-TR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    });
                    
                    // Sınav türüne göre renk
                    let sinavRenk = '#2196F3';
                    if (s.sinav_turu === 'Vize') sinavRenk = '#FF9800';
                    if (s.sinav_turu === 'Final') sinavRenk = '#F44336';
                    if (s.sinav_turu === 'Bütünleme') sinavRenk = '#9C27B0';
                    
                    html += `
                        <tr style="background: #f9fff9;">
                            <td><strong>${s.ders_kodu}</strong></td>
                            <td>${s.ders_adi}</td>
                            <td><span style="background: ${sinavRenk}; color: white; padding: 4px 12px; border-radius: 12px; font-weight: bold; font-size: 0.85em;">${s.sinav_turu}</span></td>
                            <td><strong>${formatliTarih}</strong></td>
                            <td>${s.sinav_suresi || '-'} dk</td>
                            <td>${s.sinav_yeri || '-'}</td>
                            <td style="text-align: center;"><span style="background: #E3F2FD; padding: 4px 12px; border-radius: 12px; font-weight: bold;">${s.kayitli_ogrenci_sayisi || 0}</span></td>
                            <td>${s.akademik_yil} ${s.donem}</td>
                        </tr>
                    `;
                });
            }
            
            // Geçmiş sınavlar
            if (gecmisSinavlar.length > 0) {
                html += `<tr style="background: #FFEBEE;"><td colspan="8" style="font-weight: bold; padding: 10px;">Geçmiş Sınavlar (${gecmisSinavlar.length})</td></tr>`;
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
                        <tr style="opacity: 0.7;">
                            <td>${s.ders_kodu}</td>
                            <td>${s.ders_adi}</td>
                            <td><span style="background: ${sinavRenk}; color: white; padding: 4px 12px; border-radius: 12px; font-weight: bold; font-size: 0.85em;">${s.sinav_turu}</span></td>
                            <td>${formatliTarih}</td>
                            <td>${s.sinav_suresi || '-'} dk</td>
                            <td>${s.sinav_yeri || '-'}</td>
                            <td style="text-align: center;">${s.kayitli_ogrenci_sayisi || 0}</td>
                            <td>${s.akademik_yil} ${s.donem}</td>
                        </tr>
                    `;
                });
            }
        }
        
        html += `
                    </tbody>
                </table>
            </div>
        `;
        
        contentArea.innerHTML = html;
    }
}