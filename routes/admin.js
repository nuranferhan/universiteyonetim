const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const { sql, poolPromise } = require('../config/database');

// Dashboard istatistikleri
router.get('/stats', async (req, res) => {
  try {
    const pool = await poolPromise;
    
    const ogrenciCount = await pool.request().query('SELECT COUNT(*) as count FROM Ogrenci');
    const ogretmenCount = await pool.request().query('SELECT COUNT(*) as count FROM OgretimGorevlisi');
    const dersCount = await pool.request().query('SELECT COUNT(*) as count FROM Ders');
    const bolumCount = await pool.request().query('SELECT COUNT(*) as count FROM Bolum');
    
    res.json({
      success: true,
      stats: {
        ogrenciler: ogrenciCount.recordset[0].count,
        ogretmenler: ogretmenCount.recordset[0].count,
        dersler: dersCount.recordset[0].count,
        bolumler: bolumCount.recordset[0].count
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// BÖLÜM İŞLEMLERİ
// ============================================
router.get('/bolumler', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM Bolum ORDER BY fakulte, bolum_adi');
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Tek bölüm getir
router.get('/bolumler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('SELECT * FROM Bolum WHERE bolum_id = @id');
    res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/bolumler', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { bolum_kodu, bolum_adi, fakulte } = req.body;
    
    await pool.request()
      .input('bolum_kodu', sql.VarChar, bolum_kodu)
      .input('bolum_adi', sql.VarChar, bolum_adi)
      .input('fakulte', sql.VarChar, fakulte)
      .query(`INSERT INTO Bolum (bolum_kodu, bolum_adi, fakulte) VALUES (@bolum_kodu, @bolum_adi, @fakulte)`);
    
    res.json({ success: true, message: 'Bölüm başarıyla eklendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// BÖLÜM GÜNCELLEME 
router.put('/bolumler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { bolum_kodu, bolum_adi, fakulte } = req.body;
    
    await pool.request()
      .input('bolum_id', sql.Int, req.params.id)
      .input('bolum_kodu', sql.VarChar, bolum_kodu)
      .input('bolum_adi', sql.VarChar, bolum_adi)
      .input('fakulte', sql.VarChar, fakulte)
      .query(`
        EXEC sp_UpdateBolum @bolum_id, @bolum_adi, @fakulte, @bolum_kodu
      `);
    
    res.json({ success: true, message: 'Bölüm başarıyla güncellendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/bolumler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('DELETE FROM Bolum WHERE bolum_id = @id');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// ÖĞRENCİ İŞLEMLERİ
// ============================================
router.get('/ogrenciler', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT o.*, b.bolum_adi, b.fakulte
      FROM Ogrenci o
      LEFT JOIN Bolum b ON o.bolum_id = b.bolum_id
      ORDER BY o.ogrenci_no
    `);
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Tek öğrenci getir
router.get('/ogrenciler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('SELECT * FROM Ogrenci WHERE ogrenci_id = @id');
    res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/ogrenciler', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { tc_no, ogrenci_no, ad, soyad, email, sifre, telefon, cinsiyet, bolum_id, dogum_tarihi, adres, ogrenim_seviyesi } = req.body;
    
    const hashedPassword = await bcrypt.hash(sifre, 10);
    
    await pool.request()
      .input('tc_no', sql.VarChar, tc_no)
      .input('ogrenci_no', sql.VarChar, ogrenci_no)
      .input('ad', sql.VarChar, ad)
      .input('soyad', sql.VarChar, soyad)
      .input('email', sql.VarChar, email)
      .input('sifre', sql.VarChar, hashedPassword)
      .input('telefon', sql.VarChar, telefon)
      .input('cinsiyet', sql.VarChar, cinsiyet)
      .input('bolum_id', sql.Int, bolum_id)
      .input('dogum_tarihi', sql.Date, dogum_tarihi || null)
      .input('adres', sql.VarChar, adres || null)
      .input('ogrenim_seviyesi', sql.VarChar, ogrenim_seviyesi || 'Lisans')
      .query(`
        INSERT INTO Ogrenci (tc_no, ogrenci_no, ad, soyad, email, sifre, telefon, cinsiyet, bolum_id, dogum_tarihi, adres, ogrenim_seviyesi)
        VALUES (@tc_no, @ogrenci_no, @ad, @soyad, @email, @sifre, @telefon, @cinsiyet, @bolum_id, @dogum_tarihi, @adres, @ogrenim_seviyesi)
      `);
    
    res.json({ success: true, message: 'Öğrenci başarıyla eklendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ÖĞRENCİ GÜNCELLEME 
router.put('/ogrenciler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { tc_no, ogrenci_no, ad, soyad, email, telefon, cinsiyet, bolum_id, dogum_tarihi, adres, ogrenim_seviyesi } = req.body;
    
    await pool.request()
      .input('ogrenci_id', sql.Int, req.params.id)
      .input('tc_no', sql.VarChar, tc_no)
      .input('ogrenci_no', sql.VarChar, ogrenci_no)
      .input('ad', sql.VarChar, ad)
      .input('soyad', sql.VarChar, soyad)
      .input('email', sql.VarChar, email)
      .input('telefon', sql.VarChar, telefon)
      .input('cinsiyet', sql.VarChar, cinsiyet)
      .input('bolum_id', sql.Int, bolum_id)
      .input('dogum_tarihi', sql.Date, dogum_tarihi || null)
      .input('adres', sql.VarChar, adres || null)
      .input('ogrenim_seviyesi', sql.VarChar, ogrenim_seviyesi || 'Lisans')
      .query(`
        EXEC sp_UpdateOgrenci @ogrenci_id, @tc_no, @ogrenci_no, @ad, @soyad, 
        @dogum_tarihi, @cinsiyet, @telefon, @email, @adres, @ogrenim_seviyesi, @bolum_id
      `);
    
    res.json({ success: true, message: 'Öğrenci başarıyla güncellendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/ogrenciler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('DELETE FROM Ogrenci WHERE ogrenci_id = @id');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// ÖĞRETMEN İŞLEMLERİ
// ============================================
router.get('/ogretmenler', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT o.*, b.bolum_adi, b.fakulte
      FROM OgretimGorevlisi o
      LEFT JOIN Bolum b ON o.bolum_id = b.bolum_id
      ORDER BY o.unvan, o.soyad
    `);
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Tek öğretmen getir
router.get('/ogretmenler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('SELECT * FROM OgretimGorevlisi WHERE ogretmen_id = @id');
    res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/ogretmenler', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { tc_no, ad, soyad, unvan, email, sifre, telefon, ofis_no, bolum_id } = req.body;
    
    const hashedPassword = await bcrypt.hash(sifre, 10);
    
    await pool.request()
      .input('tc_no', sql.VarChar, tc_no)
      .input('ad', sql.VarChar, ad)
      .input('soyad', sql.VarChar, soyad)
      .input('unvan', sql.VarChar, unvan)
      .input('email', sql.VarChar, email)
      .input('sifre', sql.VarChar, hashedPassword)
      .input('telefon', sql.VarChar, telefon)
      .input('ofis_no', sql.VarChar, ofis_no)
      .input('bolum_id', sql.Int, bolum_id)
      .query(`
        INSERT INTO OgretimGorevlisi (tc_no, ad, soyad, unvan, email, sifre, telefon, ofis_no, bolum_id)
        VALUES (@tc_no, @ad, @soyad, @unvan, @email, @sifre, @telefon, @ofis_no, @bolum_id)
      `);
    
    res.json({ success: true, message: 'Öğretim görevlisi başarıyla eklendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ÖĞRETMEN GÜNCELLEME 
router.put('/ogretmenler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { tc_no, ad, soyad, unvan, email, telefon, ofis_no, bolum_id } = req.body;
    
    await pool.request()
      .input('ogretmen_id', sql.Int, req.params.id)
      .input('tc_no', sql.VarChar, tc_no)
      .input('ad', sql.VarChar, ad)
      .input('soyad', sql.VarChar, soyad)
      .input('unvan', sql.VarChar, unvan)
      .input('email', sql.VarChar, email)
      .input('telefon', sql.VarChar, telefon)
      .input('ofis_no', sql.VarChar, ofis_no || null)
      .input('bolum_id', sql.Int, bolum_id)
      .query(`
        EXEC sp_UpdateOgretmen @ogretmen_id, @tc_no, @ad, @soyad, 
        @unvan, @email, @telefon, @ofis_no, @bolum_id
      `);
    
    res.json({ success: true, message: 'Öğretim görevlisi başarıyla güncellendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/ogretmenler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('DELETE FROM OgretimGorevlisi WHERE ogretmen_id = @id');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// DERS İŞLEMLERİ
// ============================================
router.get('/dersler', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT d.*, b.bolum_adi,
        CONCAT(og.unvan, ' ', og.ad, ' ', og.soyad) as ogretmen_adi
      FROM Ders d
      LEFT JOIN Bolum b ON d.bolum_id = b.bolum_id
      LEFT JOIN OgretimGorevlisi og ON d.ogretmen_id = og.ogretmen_id
      ORDER BY d.ders_kodu
    `);
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Tek ders getir
router.get('/dersler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('SELECT * FROM Ders WHERE ders_id = @id');
    res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/dersler', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { 
      ders_kodu, ders_adi, kredi, teorik_saat, pratik_saat, ects, 
      bolum_id, ogretmen_id, akademik_yil, donem, gun, 
      baslangic_saati, bitis_saati, derslik
    } = req.body;
    
    const dersResult = await pool.request()
      .input('ders_kodu', sql.VarChar, ders_kodu)
      .input('ders_adi', sql.VarChar, ders_adi)
      .input('kredi', sql.Int, kredi)
      .input('teorik_saat', sql.Int, teorik_saat)
      .input('pratik_saat', sql.Int, pratik_saat)
      .input('ects', sql.Int, ects)
      .input('bolum_id', sql.Int, bolum_id)
      .input('ogretmen_id', sql.Int, ogretmen_id || null)
      .query(`
        INSERT INTO Ders (ders_kodu, ders_adi, kredi, teorik_saat, pratik_saat, ects, bolum_id, ogretmen_id)
        OUTPUT INSERTED.ders_id
        VALUES (@ders_kodu, @ders_adi, @kredi, @teorik_saat, @pratik_saat, @ects, @bolum_id, @ogretmen_id)
      `);
    
    const dersId = dersResult.recordset[0].ders_id;
    
    if (ogretmen_id && gun && baslangic_saati && bitis_saati && derslik) {
      const baslangicSaatiFormatted = baslangic_saati.length === 5 ? baslangic_saati + ':00' : baslangic_saati;
      const bitisSaatiFormatted = bitis_saati.length === 5 ? bitis_saati + ':00' : bitis_saati;
      
      await pool.request()
        .input('ders_id', sql.Int, dersId)
        .input('ogretmen_id', sql.Int, ogretmen_id)
        .input('akademik_yil', sql.VarChar, akademik_yil)
        .input('donem', sql.VarChar, donem)
        .input('gun', sql.VarChar, gun)
        .input('baslangic_saati', sql.VarChar, baslangicSaatiFormatted)
        .input('bitis_saati', sql.VarChar, bitisSaatiFormatted)
        .input('derslik', sql.VarChar, derslik)
        .query(`
          INSERT INTO DersProgrami (ders_id, ogretmen_id, akademik_yil, donem, gun, baslangic_saati, bitis_saati, derslik)
          VALUES (@ders_id, @ogretmen_id, @akademik_yil, @donem, @gun, @baslangic_saati, @bitis_saati, @derslik)
        `);
    }
    
    res.json({ success: true, message: 'Ders başarıyla eklendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DERS GÜNCELLEME 
router.put('/dersler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { ders_kodu, ders_adi, kredi, teorik_saat, pratik_saat, ects, bolum_id, ogretmen_id } = req.body;
    
    await pool.request()
      .input('ders_id', sql.Int, req.params.id)
      .input('ders_kodu', sql.VarChar, ders_kodu)
      .input('ders_adi', sql.VarChar, ders_adi)
      .input('kredi', sql.Int, kredi)
      .input('teorik_saat', sql.Int, teorik_saat)
      .input('pratik_saat', sql.Int, pratik_saat)
      .input('ects', sql.Int, ects)
      .input('bolum_id', sql.Int, bolum_id)
      .input('ogretmen_id', sql.Int, ogretmen_id || null)
      .input('zorunlu_mu', sql.Bit, 1)
      .query(`
        EXEC sp_UpdateDers @ders_id, @ders_kodu, @ders_adi, @kredi, 
        @teorik_saat, @pratik_saat, @ects, @zorunlu_mu, @bolum_id, @ogretmen_id
      `);
    
    res.json({ success: true, message: 'Ders başarıyla güncellendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/dersler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('DELETE FROM Ders WHERE ders_id = @id');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// DERSLİK İŞLEMLERİ
// ============================================
router.get('/derslikler', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM Derslik ORDER BY derslik_kodu');
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Tek derslik getir
router.get('/derslikler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('SELECT * FROM Derslik WHERE derslik_id = @id');
    res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/derslikler', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { derslik_kodu, bina_adi, kat, kontenjan, derslik_tipi } = req.body;
    
    await pool.request()
      .input('derslik_kodu', sql.VarChar, derslik_kodu)
      .input('bina_adi', sql.VarChar, bina_adi)
      .input('kat', sql.Int, kat)
      .input('kontenjan', sql.Int, kontenjan)
      .input('derslik_tipi', sql.VarChar, derslik_tipi)
      .query(`
        INSERT INTO Derslik (derslik_kodu, bina_adi, kat, kontenjan, derslik_tipi)
        VALUES (@derslik_kodu, @bina_adi, @kat, @kontenjan, @derslik_tipi)
      `);
    
    res.json({ success: true, message: 'Derslik başarıyla eklendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DERSLİK GÜNCELLEME 
router.put('/derslikler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { derslik_kodu, bina_adi, kat, kontenjan, derslik_tipi } = req.body;
    
    await pool.request()
      .input('derslik_id', sql.Int, req.params.id)
      .input('derslik_kodu', sql.VarChar, derslik_kodu)
      .input('bina_adi', sql.VarChar, bina_adi)
      .input('kat', sql.Int, kat)
      .input('kontenjan', sql.Int, kontenjan)
      .input('derslik_tipi', sql.VarChar, derslik_tipi)
      .query(`
        EXEC sp_UpdateDerslik @derslik_id, @derslik_kodu, @bina_adi, @kat, @kontenjan, @derslik_tipi
      `);
    
    res.json({ success: true, message: 'Derslik başarıyla güncellendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/derslikler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('DELETE FROM Derslik WHERE derslik_id = @id');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// SINAV İŞLEMLERİ
// ============================================
router.get('/sinavlar', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT s.*, d.ders_adi, d.ders_kodu
      FROM Sinav s
      INNER JOIN Ders d ON s.ders_id = d.ders_id
      ORDER BY s.sinav_tarihi DESC
    `);
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Tek sınav getir
router.get('/sinavlar/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('SELECT * FROM Sinav WHERE sinav_id = @id');
    res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/sinavlar', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { ders_id, sinav_turu, sinav_tarihi, sinav_suresi, sinav_yeri, akademik_yil, donem } = req.body;
    
    await pool.request()
      .input('ders_id', sql.Int, ders_id)
      .input('sinav_turu', sql.VarChar, sinav_turu)
      .input('sinav_tarihi', sql.DateTime, sinav_tarihi)
      .input('sinav_suresi', sql.Int, sinav_suresi)
      .input('sinav_yeri', sql.VarChar, sinav_yeri)
      .input('akademik_yil', sql.VarChar, akademik_yil)
      .input('donem', sql.VarChar, donem)
      .query(`
        INSERT INTO Sinav (ders_id, sinav_turu, sinav_tarihi, sinav_suresi, sinav_yeri, akademik_yil, donem)
        VALUES (@ders_id, @sinav_turu, @sinav_tarihi, @sinav_suresi, @sinav_yeri, @akademik_yil, @donem)
      `);
    
    res.json({ success: true, message: 'Sınav başarıyla eklendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// SINAV GÜNCELLEME
router.put('/sinavlar/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { ders_id, sinav_turu, sinav_tarihi, sinav_suresi, sinav_yeri, akademik_yil, donem } = req.body;
    
    await pool.request()
      .input('sinav_id', sql.Int, req.params.id)
      .input('ders_id', sql.Int, ders_id)
      .input('sinav_turu', sql.VarChar, sinav_turu)
      .input('sinav_tarihi', sql.DateTime, sinav_tarihi)
      .input('sinav_suresi', sql.Int, sinav_suresi)
      .input('sinav_yeri', sql.VarChar, sinav_yeri || null)
      .input('akademik_yil', sql.VarChar, akademik_yil)
      .input('donem', sql.VarChar, donem)
      .query(`
        EXEC sp_UpdateSinav @sinav_id, @ders_id, @sinav_turu, @sinav_tarihi, 
        @sinav_suresi, @sinav_yeri, @akademik_yil, @donem
      `);
    
    res.json({ success: true, message: 'Sınav başarıyla güncellendi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/sinavlar/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('DELETE FROM Sinav WHERE sinav_id = @id');
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;