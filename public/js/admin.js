document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user || user.type !== 'admin') {
        window.location.href = '/';
        return;
    }

    document.getElementById('userName').textContent = user.name || user.username;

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
            loadPage(page);
            
            menuLinks.forEach(l => l.classList.remove('active'));
            e.target.classList.add('active');
        });
    });

    loadPage('dashboard');
});

async function loadPage(page) {
    switch(page) {
        case 'dashboard':
            await loadDashboard();
            break;
        case 'bolumler':
            await loadBolumler();
            break;
        case 'ogrenciler':
            await loadOgrenciler();
            break;
        case 'ogretmenler':
            await loadOgretmenler();
            break;
        case 'dersler':
            await loadDersler();
            break;
        case 'derslik':
            await loadDerslikler();
            break;
        case 'sinav':
            await loadSinavlar();
            break;
        default:
            document.getElementById('contentArea').innerHTML = `
                <div class="data-table-container">
                    <h2>${page.charAt(0).toUpperCase() + page.slice(1)}</h2>
                    <p>Bu sayfa henüz geliştirilme aşamasındadır.</p>
                </div>
            `;
    }
}

// ============================================
// DASHBOARD
// ============================================
async function loadDashboard() {
    const contentArea = document.getElementById('contentArea');
    const stats = await apiCall('/admin/stats');
    
    if (stats.success) {
        contentArea.innerHTML = `
            <h1 style="margin-bottom: 30px;">Hoş Geldiniz, Admin!</h1>
            <div class="stats-grid">
                <div class="stat-card blue">
                    <h3>Toplam Öğrenci</h3>
                    <div class="stat-value">${stats.stats.ogrenciler}</div>
                </div>
                <div class="stat-card green">
                    <h3>Öğretim Görevlisi</h3>
                    <div class="stat-value">${stats.stats.ogretmenler}</div>
                </div>
                <div class="stat-card orange">
                    <h3>Toplam Ders</h3>
                    <div class="stat-value">${stats.stats.dersler}</div>
                </div>
                <div class="stat-card purple">
                    <h3>Bölüm Sayısı</h3>
                    <div class="stat-value">${stats.stats.bolumler}</div>
                </div>
            </div>
        `;
    }
}

// ============================================
// BÖLÜM YÖNETİMİ
// ============================================
async function loadBolumler() {
    const result = await apiCall('/admin/bolumler');
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <div class="table-header">
                    <h2>Bölüm Yönetimi</h2>
                    <button class="btn-primary" onclick="showAddBolumForm()">+ Yeni Bölüm</button>
                </div>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Bölüm Kodu</th>
                            <th>Bölüm Adı</th>
                            <th>Fakülte</th>
                            <th>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        result.data.forEach(b => {
            html += `
                <tr>
                    <td>${b.bolum_kodu}</td>
                    <td>${b.bolum_adi}</td>
                    <td>${b.fakulte}</td>
                    <td>
                        <button class="btn-edit" onclick="showEditBolumForm(${b.bolum_id})">Düzenle</button>
                        <button class="btn-delete" onclick="deleteBolum(${b.bolum_id})">Sil</button>
                    </td>
                </tr>
            `;
        });
        
        html += `</tbody></table></div>`;
        document.getElementById('contentArea').innerHTML = html;
    }
}

function showAddBolumForm() {
    const html = `
        <div class="form-container">
            <h2>Yeni Bölüm Ekle</h2>
            <div class="form-grid">
                <div class="form-group">
                    <label>Bölüm Kodu *</label>
                    <input type="text" id="bolum_kodu" required>
                </div>
                <div class="form-group">
                    <label>Bölüm Adı *</label>
                    <input type="text" id="bolum_adi" required>
                </div>
                <div class="form-group">
                    <label>Fakülte *</label>
                    <input type="text" id="fakulte" required>
                </div>
            </div>
            <div class="form-actions">
                <button class="btn-success" onclick="saveBolum()">Kaydet</button>
                <button class="btn-cancel" onclick="loadBolumler()">İptal</button>
            </div>
        </div>
    `;
    document.getElementById('contentArea').innerHTML = html;
}

async function showEditBolumForm(id) {
    const result = await apiCall(`/admin/bolumler/${id}`);
    
    if (result.success) {
        const b = result.data;
        const html = `
            <div class="form-container">
                <h2>Bölüm Düzenle</h2>
                <input type="hidden" id="bolum_id" value="${b.bolum_id}">
                <div class="form-grid">
                    <div class="form-group">
                        <label>Bölüm Kodu *</label>
                        <input type="text" id="bolum_kodu" value="${b.bolum_kodu}" required>
                    </div>
                    <div class="form-group">
                        <label>Bölüm Adı *</label>
                        <input type="text" id="bolum_adi" value="${b.bolum_adi}" required>
                    </div>
                    <div class="form-group">
                        <label>Fakülte *</label>
                        <input type="text" id="fakulte" value="${b.fakulte}" required>
                    </div>
                </div>
                <div class="form-actions">
                    <button class="btn-success" onclick="updateBolum()">Güncelle</button>
                    <button class="btn-cancel" onclick="loadBolumler()">İptal</button>
                </div>
            </div>
        `;
        document.getElementById('contentArea').innerHTML = html;
    }
}

async function saveBolum() {
    const data = {
        bolum_kodu: document.getElementById('bolum_kodu').value,
        bolum_adi: document.getElementById('bolum_adi').value,
        fakulte: document.getElementById('fakulte').value
    };
    
    const result = await apiCall('/admin/bolumler', 'POST', data);
    if (result.success) {
        showNotification('Bölüm başarıyla eklendi!');
        loadBolumler();
    } else {
        showNotification(result.message, 'error');
    }
}

async function updateBolum() {
    const id = document.getElementById('bolum_id').value;
    const data = {
        bolum_kodu: document.getElementById('bolum_kodu').value,
        bolum_adi: document.getElementById('bolum_adi').value,
        fakulte: document.getElementById('fakulte').value
    };
    
    const result = await apiCall(`/admin/bolumler/${id}`, 'PUT', data);
    if (result.success) {
        showNotification('Bölüm başarıyla güncellendi!');
        loadBolumler();
    } else {
        showNotification(result.message, 'error');
    }
}

async function deleteBolum(id) {
    if (confirm('Bu bölümü silmek istediğinizden emin misiniz?')) {
        const result = await apiCall(`/admin/bolumler/${id}`, 'DELETE');
        if (result.success) {
            showNotification('Bölüm silindi!');
            loadBolumler();
        } else {
            showNotification(result.message, 'error');
        }
    }
}

// ============================================
// ÖĞRENCİ YÖNETİMİ
// ============================================
async function loadOgrenciler() {
    const result = await apiCall('/admin/ogrenciler');
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <div class="table-header">
                    <h2>Öğrenci Yönetimi</h2>
                    <button class="btn-primary" onclick="showAddOgrenciForm()">+ Yeni Öğrenci</button>
                </div>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Öğrenci No</th>
                            <th>Ad Soyad</th>
                            <th>Email</th>
                            <th>Bölüm</th>
                            <th>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        result.data.forEach(o => {
            html += `
                <tr>
                    <td>${o.ogrenci_no}</td>
                    <td>${o.ad} ${o.soyad}</td>
                    <td>${o.email}</td>
                    <td>${o.bolum_adi || '-'}</td>
                    <td>
                        <button class="btn-edit" onclick="showEditOgrenciForm(${o.ogrenci_id})">Düzenle</button>
                        <button class="btn-delete" onclick="deleteOgrenci(${o.ogrenci_id})">Sil</button>
                    </td>
                </tr>
            `;
        });
        
        html += `</tbody></table></div>`;
        document.getElementById('contentArea').innerHTML = html;
    }
}

async function showAddOgrenciForm() {
    const bolumler = await apiCall('/admin/bolumler');
    
    let bolumOptions = '';
    if (bolumler.success) {
        bolumler.data.forEach(b => {
            bolumOptions += `<option value="${b.bolum_id}">${b.bolum_adi}</option>`;
        });
    }
    
    const html = `
        <div class="form-container">
            <h2>Yeni Öğrenci Ekle</h2>
            <div class="form-grid">
                <div class="form-group">
                    <label>TC Kimlik No *</label>
                    <input type="text" id="tc_no" maxlength="11" required>
                </div>
                <div class="form-group">
                    <label>Öğrenci No *</label>
                    <input type="text" id="ogrenci_no" required>
                </div>
                <div class="form-group">
                    <label>Ad *</label>
                    <input type="text" id="ad" required>
                </div>
                <div class="form-group">
                    <label>Soyad *</label>
                    <input type="text" id="soyad" required>
                </div>
                <div class="form-group">
                    <label>Email *</label>
                    <input type="email" id="email" required>
                </div>
                <div class="form-group">
                    <label>Şifre *</label>
                    <input type="text" id="sifre" value="123456" required>
                    <small style="color: #666;">Öğrenci bu şifre ile giriş yapacak</small>
                </div>
                <div class="form-group">
                    <label>Telefon</label>
                    <input type="text" id="telefon">
                </div>
                <div class="form-group">
                    <label>Cinsiyet *</label>
                    <select id="cinsiyet" required>
                        <option value="E">Erkek</option>
                        <option value="K">Kadın</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Doğum Tarihi</label>
                    <input type="date" id="dogum_tarihi">
                </div>
                <div class="form-group">
                    <label>Bölüm *</label>
                    <select id="bolum_id" required>
                        <option value="">Seçiniz</option>
                        ${bolumOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label>Öğrenim Seviyesi</label>
                    <select id="ogrenim_seviyesi">
                        <option value="Lisans">Lisans</option>
                        <option value="Yüksek Lisans">Yüksek Lisans</option>
                        <option value="Doktora">Doktora</option>
                    </select>
                </div>
                <div class="form-group" style="grid-column: span 2;">
                    <label>Adres</label>
                    <input type="text" id="adres">
                </div>
            </div>
            <div class="form-actions">
                <button class="btn-success" onclick="saveOgrenci()">Kaydet</button>
                <button class="btn-cancel" onclick="loadOgrenciler()">İptal</button>
            </div>
        </div>
    `;
    document.getElementById('contentArea').innerHTML = html;
}

async function showEditOgrenciForm(id) {
    const result = await apiCall(`/admin/ogrenciler/${id}`);
    const bolumler = await apiCall('/admin/bolumler');
    
    if (result.success && bolumler.success) {
        const o = result.data;
        let bolumOptions = '';
        bolumler.data.forEach(b => {
            const selected = b.bolum_id === o.bolum_id ? 'selected' : '';
            bolumOptions += `<option value="${b.bolum_id}" ${selected}>${b.bolum_adi}</option>`;
        });
        
        const dogumTarihi = o.dogum_tarihi ? new Date(o.dogum_tarihi).toISOString().split('T')[0] : '';
        
        const html = `
            <div class="form-container">
                <h2>Öğrenci Düzenle</h2>
                <input type="hidden" id="ogrenci_id" value="${o.ogrenci_id}">
                <div class="form-grid">
                    <div class="form-group">
                        <label>TC Kimlik No *</label>
                        <input type="text" id="tc_no" maxlength="11" value="${o.tc_no}" required>
                    </div>
                    <div class="form-group">
                        <label>Öğrenci No *</label>
                        <input type="text" id="ogrenci_no" value="${o.ogrenci_no}" required>
                    </div>
                    <div class="form-group">
                        <label>Ad *</label>
                        <input type="text" id="ad" value="${o.ad}" required>
                    </div>
                    <div class="form-group">
                        <label>Soyad *</label>
                        <input type="text" id="soyad" value="${o.soyad}" required>
                    </div>
                    <div class="form-group">
                        <label>Email *</label>
                        <input type="email" id="email" value="${o.email}" required>
                    </div>
                    <div class="form-group">
                        <label>Telefon</label>
                        <input type="text" id="telefon" value="${o.telefon || ''}">
                    </div>
                    <div class="form-group">
                        <label>Cinsiyet *</label>
                        <select id="cinsiyet" required>
                            <option value="E" ${o.cinsiyet === 'E' ? 'selected' : ''}>Erkek</option>
                            <option value="K" ${o.cinsiyet === 'K' ? 'selected' : ''}>Kadın</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Doğum Tarihi</label>
                        <input type="date" id="dogum_tarihi" value="${dogumTarihi}">
                    </div>
                    <div class="form-group">
                        <label>Bölüm *</label>
                        <select id="bolum_id" required>
                            ${bolumOptions}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Öğrenim Seviyesi</label>
                        <select id="ogrenim_seviyesi">
                            <option value="Lisans" ${o.ogrenim_seviyesi === 'Lisans' ? 'selected' : ''}>Lisans</option>
                            <option value="Yüksek Lisans" ${o.ogrenim_seviyesi === 'Yüksek Lisans' ? 'selected' : ''}>Yüksek Lisans</option>
                            <option value="Doktora" ${o.ogrenim_seviyesi === 'Doktora' ? 'selected' : ''}>Doktora</option>
                        </select>
                    </div>
                    <div class="form-group" style="grid-column: span 2;">
                        <label>Adres</label>
                        <input type="text" id="adres" value="${o.adres || ''}">
                    </div>
                </div>
                <div class="form-actions">
                    <button class="btn-success" onclick="updateOgrenci()">Güncelle</button>
                    <button class="btn-cancel" onclick="loadOgrenciler()">İptal</button>
                </div>
            </div>
        `;
        document.getElementById('contentArea').innerHTML = html;
    }
}

async function saveOgrenci() {
    const data = {
        tc_no: document.getElementById('tc_no').value,
        ogrenci_no: document.getElementById('ogrenci_no').value,
        ad: document.getElementById('ad').value,
        soyad: document.getElementById('soyad').value,
        email: document.getElementById('email').value,
        sifre: document.getElementById('sifre').value,
        telefon: document.getElementById('telefon').value,
        cinsiyet: document.getElementById('cinsiyet').value,
        dogum_tarihi: document.getElementById('dogum_tarihi').value,
        bolum_id: document.getElementById('bolum_id').value,
        ogrenim_seviyesi: document.getElementById('ogrenim_seviyesi').value,
        adres: document.getElementById('adres').value
    };
    
    const result = await apiCall('/admin/ogrenciler', 'POST', data);
    if (result.success) {
        showNotification('Öğrenci başarıyla eklendi!');
        loadOgrenciler();
    } else {
        showNotification(result.message, 'error');
    }
}

async function updateOgrenci() {
    const id = document.getElementById('ogrenci_id').value;
    const data = {
        tc_no: document.getElementById('tc_no').value,
        ogrenci_no: document.getElementById('ogrenci_no').value,
        ad: document.getElementById('ad').value,
        soyad: document.getElementById('soyad').value,
        email: document.getElementById('email').value,
        telefon: document.getElementById('telefon').value,
        cinsiyet: document.getElementById('cinsiyet').value,
        dogum_tarihi: document.getElementById('dogum_tarihi').value,
        bolum_id: document.getElementById('bolum_id').value,
        ogrenim_seviyesi: document.getElementById('ogrenim_seviyesi').value,
        adres: document.getElementById('adres').value
    };
    
    const result = await apiCall(`/admin/ogrenciler/${id}`, 'PUT', data);
    if (result.success) {
        showNotification('Öğrenci başarıyla güncellendi!');
        loadOgrenciler();
    } else {
        showNotification(result.message, 'error');
    }
}

async function deleteOgrenci(id) {
    if (confirm('Bu öğrenciyi silmek istediğinizden emin misiniz?')) {
        const result = await apiCall(`/admin/ogrenciler/${id}`, 'DELETE');
        if (result.success) {
            showNotification('Öğrenci silindi!');
            loadOgrenciler();
        } else {
            showNotification(result.message, 'error');
        }
    }
}

// ============================================
// ÖĞRETMEN YÖNETİMİ
// ============================================
async function loadOgretmenler() {
    const result = await apiCall('/admin/ogretmenler');
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <div class="table-header">
                    <h2>Öğretim Görevlisi Yönetimi</h2>
                    <button class="btn-primary" onclick="showAddOgretmenForm()">+ Yeni Öğretim Görevlisi</button>
                </div>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ad Soyad</th>
                            <th>Unvan</th>
                            <th>Email</th>
                            <th>Bölüm</th>
                            <th>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        result.data.forEach(o => {
            html += `
                <tr>
                    <td>${o.ad} ${o.soyad}</td>
                    <td>${o.unvan}</td>
                    <td>${o.email}</td>
                    <td>${o.bolum_adi || '-'}</td>
                    <td>
                        <button class="btn-edit" onclick="showEditOgretmenForm(${o.ogretmen_id})">Düzenle</button>
                        <button class="btn-delete" onclick="deleteOgretmen(${o.ogretmen_id})">Sil</button>
                    </td>
                </tr>
            `;
        });
        
        html += `</tbody></table></div>`;
        document.getElementById('contentArea').innerHTML = html;
    }
}

async function showAddOgretmenForm() {
    const bolumler = await apiCall('/admin/bolumler');
    
    let bolumOptions = '';
    if (bolumler.success) {
        bolumler.data.forEach(b => {
            bolumOptions += `<option value="${b.bolum_id}">${b.bolum_adi}</option>`;
        });
    }
    
    const html = `
        <div class="form-container">
            <h2>Yeni Öğretim Görevlisi Ekle</h2>
            <div class="form-grid">
                <div class="form-group">
                    <label>TC Kimlik No *</label>
                    <input type="text" id="tc_no" maxlength="11" required>
                </div>
                <div class="form-group">
                    <label>Ad *</label>
                    <input type="text" id="ad" required>
                </div>
                <div class="form-group">
                    <label>Soyad *</label>
                    <input type="text" id="soyad" required>
                </div>
                <div class="form-group">
                    <label>Unvan *</label>
                    <select id="unvan" required>
                        <option value="">Seçiniz</option>
                        <option value="Profesör">Profesör</option>
                        <option value="Doçent">Doçent</option>
                        <option value="Dr. Öğr. Üyesi">Dr. Öğr. Üyesi</option>
                        <option value="Öğr. Gör.">Öğr. Gör.</option>
                        <option value="Araş. Gör.">Araş. Gör.</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Email *</label>
                    <input type="email" id="email" required>
                </div>
                <div class="form-group">
                    <label>Şifre *</label>
                    <input type="text" id="sifre" value="123456" required>
                    <small style="color: #666;">Öğretmen bu şifre ile giriş yapacak</small>
                </div>
                <div class="form-group">
                    <label>Telefon</label>
                    <input type="text" id="telefon">
                </div>
                <div class="form-group">
                    <label>Ofis No</label>
                    <input type="text" id="ofis_no">
                </div>
                <div class="form-group">
                    <label>Bölüm *</label>
                    <select id="bolum_id" required>
                        <option value="">Seçiniz</option>
                        ${bolumOptions}
                    </select>
                </div>
            </div>
            <div class="form-actions">
                <button class="btn-success" onclick="saveOgretmen()">Kaydet</button>
                <button class="btn-cancel" onclick="loadOgretmenler()">İptal</button>
            </div>
        </div>
    `;
    document.getElementById('contentArea').innerHTML = html;
}

async function showEditOgretmenForm(id) {
    const result = await apiCall(`/admin/ogretmenler/${id}`);
    const bolumler = await apiCall('/admin/bolumler');
    
    if (result.success && bolumler.success) {
        const o = result.data;
        let bolumOptions = '';
        bolumler.data.forEach(b => {
            const selected = b.bolum_id === o.bolum_id ? 'selected' : '';
            bolumOptions += `<option value="${b.bolum_id}" ${selected}>${b.bolum_adi}</option>`;
        });
        
        const html = `
            <div class="form-container">
                <h2>Öğretim Görevlisi Düzenle</h2>
                <input type="hidden" id="ogretmen_id" value="${o.ogretmen_id}">
                <div class="form-grid">
                    <div class="form-group">
                        <label>TC Kimlik No *</label>
                        <input type="text" id="tc_no" maxlength="11" value="${o.tc_no}" required>
                    </div>
                    <div class="form-group">
                        <label>Ad *</label>
                        <input type="text" id="ad" value="${o.ad}" required>
                    </div>
                    <div class="form-group">
                        <label>Soyad *</label>
                        <input type="text" id="soyad" value="${o.soyad}" required>
                    </div>
                    <div class="form-group">
                        <label>Unvan *</label>
                        <select id="unvan" required>
                            <option value="Profesör" ${o.unvan === 'Profesör' ? 'selected' : ''}>Profesör</option>
                            <option value="Doçent" ${o.unvan === 'Doçent' ? 'selected' : ''}>Doçent</option>
                            <option value="Dr. Öğr. Üyesi" ${o.unvan === 'Dr. Öğr. Üyesi' ? 'selected' : ''}>Dr. Öğr. Üyesi</option>
                            <option value="Öğr. Gör." ${o.unvan === 'Öğr. Gör.' ? 'selected' : ''}>Öğr. Gör.</option>
                            <option value="Araş. Gör." ${o.unvan === 'Araş. Gör.' ? 'selected' : ''}>Araş. Gör.</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Email *</label>
                        <input type="email" id="email" value="${o.email}" required>
                    </div>
                    <div class="form-group">
                        <label>Telefon</label>
                        <input type="text" id="telefon" value="${o.telefon || ''}">
                    </div>
                    <div class="form-group">
                        <label>Ofis No</label>
                        <input type="text" id="ofis_no" value="${o.ofis_no || ''}">
                    </div>
                    <div class="form-group">
                        <label>Bölüm *</label>
                        <select id="bolum_id" required>
                            ${bolumOptions}
                        </select>
                    </div>
                </div>
                <div class="form-actions">
                    <button class="btn-success" onclick="updateOgretmen()">Güncelle</button>
                    <button class="btn-cancel" onclick="loadOgretmenler()">İptal</button>
                </div>
            </div>
        `;
        document.getElementById('contentArea').innerHTML = html;
    }
}

async function saveOgretmen() {
    const data = {
        tc_no: document.getElementById('tc_no').value,
        ad: document.getElementById('ad').value,
        soyad: document.getElementById('soyad').value,
        unvan: document.getElementById('unvan').value,
        email: document.getElementById('email').value,
        sifre: document.getElementById('sifre').value,
        telefon: document.getElementById('telefon').value,
        ofis_no: document.getElementById('ofis_no').value,
        bolum_id: document.getElementById('bolum_id').value
    };
    
    const result = await apiCall('/admin/ogretmenler', 'POST', data);
    if (result.success) {
        showNotification('Öğretim görevlisi başarıyla eklendi!');
        loadOgretmenler();
    } else {
        showNotification(result.message, 'error');
    }
}

async function updateOgretmen() {
    const id = document.getElementById('ogretmen_id').value;
    const data = {
        tc_no: document.getElementById('tc_no').value,
        ad: document.getElementById('ad').value,
        soyad: document.getElementById('soyad').value,
        unvan: document.getElementById('unvan').value,
        email: document.getElementById('email').value,
        telefon: document.getElementById('telefon').value,
        ofis_no: document.getElementById('ofis_no').value,
        bolum_id: document.getElementById('bolum_id').value
    };
    
    const result = await apiCall(`/admin/ogretmenler/${id}`, 'PUT', data);
    if (result.success) {
        showNotification('Öğretim görevlisi başarıyla güncellendi!');
        loadOgretmenler();
    } else {
        showNotification(result.message, 'error');
    }
}

async function deleteOgretmen(id) {
    if (confirm('Bu öğretim görevlisini silmek istediğinizden emin misiniz?')) {
        const result = await apiCall(`/admin/ogretmenler/${id}`, 'DELETE');
        if (result.success) {
            showNotification('Öğretim görevlisi silindi!');
            loadOgretmenler();
        } else {
            showNotification(result.message, 'error');
        }
    }
}

// ============================================
// DERS YÖNETİMİ
// ============================================
async function loadDersler() {
    const result = await apiCall('/admin/dersler');
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <div class="table-header">
                    <h2>Ders Yönetimi</h2>
                    <button class="btn-primary" onclick="showAddDersForm()">+ Yeni Ders</button>
                </div>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ders Kodu</th>
                            <th>Ders Adı</th>
                            <th>Kredi</th>
                            <th>Bölüm</th>
                            <th>Öğretim Görevlisi</th>
                            <th>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        result.data.forEach(d => {
            html += `
                <tr>
                    <td>${d.ders_kodu}</td>
                    <td>${d.ders_adi}</td>
                    <td>${d.kredi}</td>
                    <td>${d.bolum_adi || '-'}</td>
                    <td>${d.ogretmen_adi || 'Atanmadı'}</td>
                    <td>
                        <button class="btn-edit" onclick="showEditDersForm(${d.ders_id})">Düzenle</button>
                        <button class="btn-delete" onclick="deleteDers(${d.ders_id})">Sil</button>
                    </td>
                </tr>
            `;
        });
        
        html += `</tbody></table></div>`;
        document.getElementById('contentArea').innerHTML = html;
    }
}

async function showAddDersForm() {
    const bolumler = await apiCall('/admin/bolumler');
    const ogretmenler = await apiCall('/admin/ogretmenler');
    const derslikler = await apiCall('/admin/derslikler');
    
    let bolumOptions = '';
    if (bolumler.success) {
        bolumler.data.forEach(b => {
            bolumOptions += `<option value="${b.bolum_id}">${b.bolum_adi}</option>`;
        });
    }
    
    let ogretmenOptions = '<option value="">Seçiniz (İsteğe Bağlı)</option>';
    if (ogretmenler.success) {
        ogretmenler.data.forEach(o => {
            ogretmenOptions += `<option value="${o.ogretmen_id}">${o.unvan} ${o.ad} ${o.soyad}</option>`;
        });
    }
    
    let derslikOptions = '<option value="">Seçiniz</option>';
    if (derslikler.success) {
        derslikler.data.forEach(d => {
            derslikOptions += `<option value="${d.derslik_kodu}">${d.derslik_kodu} - ${d.bina_adi}</option>`;
        });
    }
    
    const html = `
        <div class="form-container">
            <h2>Yeni Ders Ekle</h2>
            <div class="form-grid">
                <div class="form-group">
                    <label>Ders Kodu *</label>
                    <input type="text" id="ders_kodu" required>
                </div>
                <div class="form-group">
                    <label>Ders Adı *</label>
                    <input type="text" id="ders_adi" required>
                </div>
                <div class="form-group">
                    <label>Kredi *</label>
                    <input type="number" id="kredi" min="1" max="10" required>
                </div>
                <div class="form-group">
                    <label>Teorik Saat</label>
                    <input type="number" id="teorik_saat" value="3">
                </div>
                <div class="form-group">
                    <label>Pratik Saat</label>
                    <input type="number" id="pratik_saat" value="0">
                </div>
                <div class="form-group">
                    <label>ECTS</label>
                    <input type="number" id="ects">
                </div>
                <div class="form-group">
                    <label>Bölüm *</label>
                    <select id="bolum_id" required>
                        <option value="">Seçiniz</option>
                        ${bolumOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label>Öğretim Görevlisi</label>
                    <select id="ogretmen_id">
                        ${ogretmenOptions}
                    </select>
                </div>
            </div>
            
            <div style="margin: 30px 0; padding: 20px; background: #f8f9fa; border-radius: 8px;">
                <h3 style="margin-bottom: 15px;">Ders Programı Bilgileri</h3>
                <p style="color: #666; margin-bottom: 15px;">Öğretmen seçerseniz bu bilgileri de doldurabilirsiniz (İsteğe bağlı)</p>
                <div class="form-grid">
                    <div class="form-group">
                        <label>Akademik Yıl</label>
                        <input type="text" id="akademik_yil" value="2024-2025">
                    </div>
                    <div class="form-group">
                        <label>Dönem</label>
                        <select id="donem">
                            <option value="Güz">Güz</option>
                            <option value="Bahar">Bahar</option>
                            <option value="Yaz">Yaz</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Ders Günü</label>
                        <select id="gun">
                            <option value="">Seçiniz</option>
                            <option value="Pazartesi">Pazartesi</option>
                            <option value="Salı">Salı</option>
                            <option value="Çarşamba">Çarşamba</option>
                            <option value="Perşembe">Perşembe</option>
                            <option value="Cuma">Cuma</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Başlangıç Saati</label>
                        <input type="time" id="baslangic_saati" value="09:00">
                    </div>
                    <div class="form-group">
                        <label>Bitiş Saati</label>
                        <input type="time" id="bitis_saati" value="11:00">
                    </div>
                    <div class="form-group">
                        <label>Derslik</label>
                        <select id="derslik">
                            ${derslikOptions}
                        </select>
                    </div>
                </div>
            </div>
            
            <div class="form-actions">
                <button class="btn-success" onclick="saveDers()">Kaydet</button>
                <button class="btn-cancel" onclick="loadDersler()">İptal</button>
            </div>
        </div>
    `;
    document.getElementById('contentArea').innerHTML = html;
}

async function showEditDersForm(id) {
    const result = await apiCall(`/admin/dersler/${id}`);
    const bolumler = await apiCall('/admin/bolumler');
    const ogretmenler = await apiCall('/admin/ogretmenler');
    
    if (result.success && bolumler.success && ogretmenler.success) {
        const d = result.data;
        
        let bolumOptions = '';
        bolumler.data.forEach(b => {
            const selected = b.bolum_id === d.bolum_id ? 'selected' : '';
            bolumOptions += `<option value="${b.bolum_id}" ${selected}>${b.bolum_adi}</option>`;
        });
        
        let ogretmenOptions = '<option value="">Seçiniz (İsteğe Bağlı)</option>';
        ogretmenler.data.forEach(o => {
            const selected = o.ogretmen_id === d.ogretmen_id ? 'selected' : '';
            ogretmenOptions += `<option value="${o.ogretmen_id}" ${selected}>${o.unvan} ${o.ad} ${o.soyad}</option>`;
        });
        
        const html = `
            <div class="form-container">
                <h2>Ders Düzenle</h2>
                <input type="hidden" id="ders_id" value="${d.ders_id}">
                <div class="form-grid">
                    <div class="form-group">
                        <label>Ders Kodu *</label>
                        <input type="text" id="ders_kodu" value="${d.ders_kodu}" required>
                    </div>
                    <div class="form-group">
                        <label>Ders Adı *</label>
                        <input type="text" id="ders_adi" value="${d.ders_adi}" required>
                    </div>
                    <div class="form-group">
                        <label>Kredi *</label>
                        <input type="number" id="kredi" min="1" max="10" value="${d.kredi}" required>
                    </div>
                    <div class="form-group">
                        <label>Teorik Saat</label>
                        <input type="number" id="teorik_saat" value="${d.teorik_saat}">
                    </div>
                    <div class="form-group">
                        <label>Pratik Saat</label>
                        <input type="number" id="pratik_saat" value="${d.pratik_saat}">
                    </div>
                    <div class="form-group">
                        <label>ECTS</label>
                        <input type="number" id="ects" value="${d.ects || ''}">
                    </div>
                    <div class="form-group">
                        <label>Bölüm *</label>
                        <select id="bolum_id" required>
                            ${bolumOptions}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Öğretim Görevlisi</label>
                        <select id="ogretmen_id">
                            ${ogretmenOptions}
                        </select>
                    </div>
                </div>
                <div class="form-actions">
                    <button class="btn-success" onclick="updateDers()">Güncelle</button>
                    <button class="btn-cancel" onclick="loadDersler()">İptal</button>
                </div>
            </div>
        `;
        document.getElementById('contentArea').innerHTML = html;
    }
}

async function saveDers() {
    const ogretmen_id = document.getElementById('ogretmen_id').value;
    const gun = document.getElementById('gun').value;
    const derslik = document.getElementById('derslik').value;
    
    if (ogretmen_id && (!gun || !derslik)) {
        showNotification('Öğretmen seçtiniz, lütfen ders günü ve derslik bilgilerini de doldurun!', 'error');
        return;
    }
    
    const data = {
        ders_kodu: document.getElementById('ders_kodu').value,
        ders_adi: document.getElementById('ders_adi').value,
        kredi: document.getElementById('kredi').value,
        teorik_saat: document.getElementById('teorik_saat').value,
        pratik_saat: document.getElementById('pratik_saat').value,
        ects: document.getElementById('ects').value,
        bolum_id: document.getElementById('bolum_id').value,
        ogretmen_id: ogretmen_id || null,
        akademik_yil: document.getElementById('akademik_yil').value,
        donem: document.getElementById('donem').value,
        gun: gun || null,
        baslangic_saati: document.getElementById('baslangic_saati').value || null,
        bitis_saati: document.getElementById('bitis_saati').value || null,
        derslik: derslik || null
    };
    
    const result = await apiCall('/admin/dersler', 'POST', data);
    if (result.success) {
        showNotification('Ders başarıyla eklendi!');
        loadDersler();
    } else {
        showNotification(result.message, 'error');
    }
}

async function updateDers() {
    const id = document.getElementById('ders_id').value;
    const data = {
        ders_kodu: document.getElementById('ders_kodu').value,
        ders_adi: document.getElementById('ders_adi').value,
        kredi: document.getElementById('kredi').value,
        teorik_saat: document.getElementById('teorik_saat').value,
        pratik_saat: document.getElementById('pratik_saat').value,
        ects: document.getElementById('ects').value,
        bolum_id: document.getElementById('bolum_id').value,
        ogretmen_id: document.getElementById('ogretmen_id').value || null
    };
    
    const result = await apiCall(`/admin/dersler/${id}`, 'PUT', data);
    if (result.success) {
        showNotification('Ders başarıyla güncellendi!');
        loadDersler();
    } else {
        showNotification(result.message, 'error');
    }
}

async function deleteDers(id) {
    if (confirm('Bu dersi silmek istediğinizden emin misiniz?')) {
        const result = await apiCall(`/admin/dersler/${id}`, 'DELETE');
        if (result.success) {
            showNotification('Ders silindi!');
            loadDersler();
        } else {
            showNotification(result.message, 'error');
        }
    }
}

// ============================================
// DERSLİK YÖNETİMİ
// ============================================
async function loadDerslikler() {
    const result = await apiCall('/admin/derslikler');
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <div class="table-header">
                    <h2>Derslik Yönetimi</h2>
                    <button class="btn-primary" onclick="showAddDerslikForm()">+ Yeni Derslik</button>
                </div>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Derslik Kodu</th>
                            <th>Bina</th>
                            <th>Kat</th>
                            <th>Kapasite</th>
                            <th>Tip</th>
                            <th>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        result.data.forEach(d => {
            html += `
                <tr>
                    <td>${d.derslik_kodu}</td>
                    <td>${d.bina_adi}</td>
                    <td>${d.kat || '-'}</td>
                    <td>${d.kontenjan}</td>
                    <td>${d.derslik_tipi}</td>
                    <td>
                        <button class="btn-edit" onclick="showEditDerslikForm(${d.derslik_id})">Düzenle</button>
                        <button class="btn-delete" onclick="deleteDerslik(${d.derslik_id})">Sil</button>
                    </td>
                </tr>
            `;
        });
        
        html += `</tbody></table></div>`;
        document.getElementById('contentArea').innerHTML = html;
    }
}

function showAddDerslikForm() {
    const html = `
        <div class="form-container">
            <h2>Yeni Derslik Ekle</h2>
            <div class="form-grid">
                <div class="form-group">
                    <label>Derslik Kodu *</label>
                    <input type="text" id="derslik_kodu" placeholder="Örn: A-101" required>
                </div>
                <div class="form-group">
                    <label>Bina Adı *</label>
                    <input type="text" id="bina_adi" placeholder="Örn: A Blok" required>
                </div>
                <div class="form-group">
                    <label>Kat</label>
                    <input type="number" id="kat" placeholder="Örn: 1">
                </div>
                <div class="form-group">
                    <label>Kapasite *</label>
                    <input type="number" id="kontenjan" min="1" required>
                </div>
                <div class="form-group">
                    <label>Derslik Tipi *</label>
                    <select id="derslik_tipi" required>
                        <option value="Normal">Normal</option>
                        <option value="Laboratuvar">Laboratuvar</option>
                        <option value="Amfi">Amfi</option>
                        <option value="Atölye">Atölye</option>
                        <option value="Bilgisayar Lab">Bilgisayar Lab</option>
                        <option value="Konferans Salonu">Konferans Salonu</option>
                    </select>
                </div>
            </div>
            <div class="form-actions">
                <button class="btn-success" onclick="saveDerslik()">Kaydet</button>
                <button class="btn-cancel" onclick="loadDerslikler()">İptal</button>
            </div>
        </div>
    `;
    document.getElementById('contentArea').innerHTML = html;
}

async function showEditDerslikForm(id) {
    const result = await apiCall(`/admin/derslikler/${id}`);
    
    if (result.success) {
        const d = result.data;
        const html = `
            <div class="form-container">
                <h2>Derslik Düzenle</h2>
                <input type="hidden" id="derslik_id" value="${d.derslik_id}">
                <div class="form-grid">
                    <div class="form-group">
                        <label>Derslik Kodu *</label>
                        <input type="text" id="derslik_kodu" value="${d.derslik_kodu}" required>
                    </div>
                    <div class="form-group">
                        <label>Bina Adı *</label>
                        <input type="text" id="bina_adi" value="${d.bina_adi}" required>
                    </div>
                    <div class="form-group">
                        <label>Kat</label>
                        <input type="number" id="kat" value="${d.kat || ''}">
                    </div>
                    <div class="form-group">
                        <label>Kapasite *</label>
                        <input type="number" id="kontenjan" min="1" value="${d.kontenjan}" required>
                    </div>
                    <div class="form-group">
                        <label>Derslik Tipi *</label>
                        <select id="derslik_tipi" required>
                            <option value="Normal" ${d.derslik_tipi === 'Normal' ? 'selected' : ''}>Normal</option>
                            <option value="Laboratuvar" ${d.derslik_tipi === 'Laboratuvar' ? 'selected' : ''}>Laboratuvar</option>
                            <option value="Amfi" ${d.derslik_tipi === 'Amfi' ? 'selected' : ''}>Amfi</option>
                            <option value="Atölye" ${d.derslik_tipi === 'Atölye' ? 'selected' : ''}>Atölye</option>
                            <option value="Bilgisayar Lab" ${d.derslik_tipi === 'Bilgisayar Lab' ? 'selected' : ''}>Bilgisayar Lab</option>
                            <option value="Konferans Salonu" ${d.derslik_tipi === 'Konferans Salonu' ? 'selected' : ''}>Konferans Salonu</option>
                        </select>
                    </div>
                </div>
                <div class="form-actions">
                    <button class="btn-success" onclick="updateDerslik()">Güncelle</button>
                    <button class="btn-cancel" onclick="loadDerslikler()">İptal</button>
                </div>
            </div>
        `;
        document.getElementById('contentArea').innerHTML = html;
    }
}

async function saveDerslik() {
    const data = {
        derslik_kodu: document.getElementById('derslik_kodu').value,
        bina_adi: document.getElementById('bina_adi').value,
        kat: document.getElementById('kat').value || null,
        kontenjan: document.getElementById('kontenjan').value,
        derslik_tipi: document.getElementById('derslik_tipi').value
    };
    
    const result = await apiCall('/admin/derslikler', 'POST', data);
    if (result.success) {
        showNotification('Derslik başarıyla eklendi!');
        loadDerslikler();
    } else {
        showNotification(result.message, 'error');
    }
}

async function updateDerslik() {
    const id = document.getElementById('derslik_id').value;
    const data = {
        derslik_kodu: document.getElementById('derslik_kodu').value,
        bina_adi: document.getElementById('bina_adi').value,
        kat: document.getElementById('kat').value || null,
        kontenjan: document.getElementById('kontenjan').value,
        derslik_tipi: document.getElementById('derslik_tipi').value
    };
    
    const result = await apiCall(`/admin/derslikler/${id}`, 'PUT', data);
    if (result.success) {
        showNotification('Derslik başarıyla güncellendi!');
        loadDerslikler();
    } else {
        showNotification(result.message, 'error');
    }
}

async function deleteDerslik(id) {
    if (confirm('Bu dersliği silmek istediğinizden emin misiniz?')) {
        const result = await apiCall(`/admin/derslikler/${id}`, 'DELETE');
        if (result.success) {
            showNotification('Derslik silindi!');
            loadDerslikler();
        } else {
            showNotification(result.message, 'error');
        }
    }
}

// ============================================
// SINAV YÖNETİMİ
// ============================================
async function loadSinavlar() {
    const result = await apiCall('/admin/sinavlar');
    
    if (result.success) {
        let html = `
            <div class="data-table-container">
                <div class="table-header">
                    <h2>Sınav Yönetimi</h2>
                    <button class="btn-primary" onclick="showAddSinavForm()">+ Yeni Sınav</button>
                </div>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ders</th>
                            <th>Sınav Türü</th>
                            <th>Tarih</th>
                            <th>Süre (dk)</th>
                            <th>Yer</th>
                            <th>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
        `;
        
        result.data.forEach(s => {
            const tarih = new Date(s.sinav_tarihi).toLocaleString('tr-TR');
            html += `
                <tr>
                    <td>${s.ders_adi}</td>
                    <td>${s.sinav_turu}</td>
                    <td>${tarih}</td>
                    <td>${s.sinav_suresi || '-'}</td>
                    <td>${s.sinav_yeri || '-'}</td>
                    <td>
                        <button class="btn-edit" onclick="showEditSinavForm(${s.sinav_id})">Düzenle</button>
                        <button class="btn-delete" onclick="deleteSinav(${s.sinav_id})">Sil</button>
                    </td>
                </tr>
            `;
        });
        
        html += `</tbody></table></div>`;
        document.getElementById('contentArea').innerHTML = html;
    }
}

async function showAddSinavForm() {
    const dersler = await apiCall('/admin/dersler');
    
    let dersOptions = '';
    if (dersler.success) {
        dersler.data.forEach(d => {
            dersOptions += `<option value="${d.ders_id}">${d.ders_kodu} - ${d.ders_adi}</option>`;
        });
    }
    
    const html = `
        <div class="form-container">
            <h2>Yeni Sınav Ekle</h2>
            <div class="form-grid">
                <div class="form-group">
                    <label>Ders *</label>
                    <select id="ders_id" required>
                        <option value="">Seçiniz</option>
                        ${dersOptions}
                    </select>
                </div>
                <div class="form-group">
                    <label>Sınav Türü *</label>
                    <select id="sinav_turu" required>
                        <option value="Vize">Vize</option>
                        <option value="Final">Final</option>
                        <option value="Bütünleme">Bütünleme</option>
                        <option value="Kısa Sınav">Kısa Sınav</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Tarih ve Saat *</label>
                    <input type="datetime-local" id="sinav_tarihi" required>
                </div>
                <div class="form-group">
                    <label>Süre (dakika)</label>
                    <input type="number" id="sinav_suresi" value="90" min="0">
                </div>
                <div class="form-group">
                    <label>Sınav Yeri</label>
                    <input type="text" id="sinav_yeri" placeholder="Örn: A-101">
                </div>
                <div class="form-group">
                    <label>Akademik Yıl *</label>
                    <input type="text" id="akademik_yil" value="2024-2025" required>
                </div>
                <div class="form-group">
                    <label>Dönem *</label>
                    <select id="donem" required>
                        <option value="Güz">Güz</option>
                        <option value="Bahar">Bahar</option>
                        <option value="Yaz">Yaz</option>
                    </select>
                </div>
            </div>
            <div class="form-actions">
                <button class="btn-success" onclick="saveSinav()">Kaydet</button>
                <button class="btn-cancel" onclick="loadSinavlar()">İptal</button>
            </div>
        </div>
    `;
    document.getElementById('contentArea').innerHTML = html;
}

async function showEditSinavForm(id) {
    const result = await apiCall(`/admin/sinavlar/${id}`);
    const dersler = await apiCall('/admin/dersler');
    
    if (result.success && dersler.success) {
        const s = result.data;
        
        let dersOptions = '';
        dersler.data.forEach(d => {
            const selected = d.ders_id === s.ders_id ? 'selected' : '';
            dersOptions += `<option value="${d.ders_id}" ${selected}>${d.ders_kodu} - ${d.ders_adi}</option>`;
        });
        
        const tarih = new Date(s.sinav_tarihi).toISOString().slice(0, 16);
        
        const html = `
            <div class="form-container">
                <h2>Sınav Düzenle</h2>
                <input type="hidden" id="sinav_id" value="${s.sinav_id}">
                <div class="form-grid">
                    <div class="form-group">
                        <label>Ders *</label>
                        <select id="ders_id" required>
                            ${dersOptions}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Sınav Türü *</label>
                        <select id="sinav_turu" required>
                            <option value="Vize" ${s.sinav_turu === 'Vize' ? 'selected' : ''}>Vize</option>
                            <option value="Final" ${s.sinav_turu === 'Final' ? 'selected' : ''}>Final</option>
                            <option value="Bütünleme" ${s.sinav_turu === 'Bütünleme' ? 'selected' : ''}>Bütünleme</option>
                            <option value="Kısa Sınav" ${s.sinav_turu === 'Kısa Sınav' ? 'selected' : ''}>Kısa Sınav</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Tarih ve Saat *</label>
                        <input type="datetime-local" id="sinav_tarihi" value="${tarih}" required>
                    </div>
                    <div class="form-group">
                        <label>Süre (dakika)</label>
                        <input type="number" id="sinav_suresi" value="${s.sinav_suresi || ''}" min="0">
                    </div>
                    <div class="form-group">
                        <label>Sınav Yeri</label>
                        <input type="text" id="sinav_yeri" value="${s.sinav_yeri || ''}">
                    </div>
                    <div class="form-group">
                        <label>Akademik Yıl *</label>
                        <input type="text" id="akademik_yil" value="${s.akademik_yil}" required>
                    </div>
                    <div class="form-group">
                        <label>Dönem *</label>
                        <select id="donem" required>
                            <option value="Güz" ${s.donem === 'Güz' ? 'selected' : ''}>Güz</option>
                            <option value="Bahar" ${s.donem === 'Bahar' ? 'selected' : ''}>Bahar</option>
                            <option value="Yaz" ${s.donem === 'Yaz' ? 'selected' : ''}>Yaz</option>
                        </select>
                    </div>
                </div>
                <div class="form-actions">
                    <button class="btn-success" onclick="updateSinav()">Güncelle</button>
                    <button class="btn-cancel" onclick="loadSinavlar()">İptal</button>
                </div>
            </div>
        `;
        document.getElementById('contentArea').innerHTML = html;
    }
}

async function saveSinav() {
    const data = {
        ders_id: document.getElementById('ders_id').value,
        sinav_turu: document.getElementById('sinav_turu').value,
        sinav_tarihi: document.getElementById('sinav_tarihi').value,
        sinav_suresi: document.getElementById('sinav_suresi').value || null,
        sinav_yeri: document.getElementById('sinav_yeri').value || null,
        akademik_yil: document.getElementById('akademik_yil').value,
        donem: document.getElementById('donem').value
    };
    
    const result = await apiCall('/admin/sinavlar', 'POST', data);
    if (result.success) {
        showNotification('Sınav başarıyla eklendi!');
        loadSinavlar();
    } else {
        showNotification(result.message, 'error');
    }
}

async function updateSinav() {
    const id = document.getElementById('sinav_id').value;
    const data = {
        ders_id: document.getElementById('ders_id').value,
        sinav_turu: document.getElementById('sinav_turu').value,
        sinav_tarihi: document.getElementById('sinav_tarihi').value,
        sinav_suresi: document.getElementById('sinav_suresi').value || null,
        sinav_yeri: document.getElementById('sinav_yeri').value || null,
        akademik_yil: document.getElementById('akademik_yil').value,
        donem: document.getElementById('donem').value
    };
    
    const result = await apiCall(`/admin/sinavlar/${id}`, 'PUT', data);
    if (result.success) {
        showNotification('Sınav başarıyla güncellendi!');
        loadSinavlar();
    } else {
        showNotification(result.message, 'error');
    }
}

async function deleteSinav(id) {
    if (confirm('Bu sınavı silmek istediğinizden emin misiniz?')) {
        const result = await apiCall(`/admin/sinavlar/${id}`, 'DELETE');
        if (result.success) {
            showNotification('Sınav silindi!');
            loadSinavlar();
        } else {
            showNotification(result.message, 'error');
        }
    }
}