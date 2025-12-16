const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../config/database');

// Dashboard istatistikleri
router.get('/dashboard-stats/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const dersResult = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT COUNT(DISTINCT ders_id) as ders_sayisi
        FROM (
          SELECT ders_id FROM Ders WHERE ogretmen_id = @id
          UNION
          SELECT ders_id FROM DersProgrami WHERE ogretmen_id = @id
        ) AS TumDersler
      `);
    
    const ogrenciResult = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT COUNT(DISTINCT dk.ogrenci_id) as toplam_ogrenci
        FROM DersKayit dk
        WHERE dk.ders_id IN (
          SELECT ders_id FROM Ders WHERE ogretmen_id = @id
          UNION
          SELECT ders_id FROM DersProgrami WHERE ogretmen_id = @id
        )
      `);
    
    const bekleyenResult = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT COUNT(DISTINCT dk.ogrenci_id) as bekleyen_islem
        FROM DersKayit dk
        LEFT JOIN Notlar n ON dk.ogrenci_id = n.ogrenci_id AND dk.ders_id = n.ders_id
        WHERE dk.ders_id IN (
          SELECT ders_id FROM Ders WHERE ogretmen_id = @id
          UNION
          SELECT ders_id FROM DersProgrami WHERE ogretmen_id = @id
        )
        AND n.not_id IS NULL
      `);
    
    const tamamlananResult = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT COUNT(DISTINCT n.ogrenci_id) as tamamlanan
        FROM Notlar n
        WHERE n.ders_id IN (
          SELECT ders_id FROM Ders WHERE ogretmen_id = @id
          UNION
          SELECT ders_id FROM DersProgrami WHERE ogretmen_id = @id
        )
      `);
    
    const dersSayisi = dersResult.recordset[0]?.ders_sayisi || 0;
    const toplamOgrenci = ogrenciResult.recordset[0]?.toplam_ogrenci || 0;
    const bekleyenIslem = bekleyenResult.recordset[0]?.bekleyen_islem || 0;
    const tamamlanan = tamamlananResult.recordset[0]?.tamamlanan || 0;
    
    res.json({ 
      success: true, 
      data: {
        ders_sayisi: dersSayisi,
        toplam_ogrenci: toplamOgrenci,
        bekleyen_islem: bekleyenIslem,
        tamamlanan: tamamlanan
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğretmen profil bilgileri
router.get('/profil/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT o.*, b.bolum_adi, b.fakulte
        FROM OgretimGorevlisi o
        LEFT JOIN Bolum b ON o.bolum_id = b.bolum_id
        WHERE o.ogretmen_id = @id
      `);
    
    res.json({ success: true, data: result.recordset[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğretmenin verdiği dersler
router.get('/dersler/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT DISTINCT d.ders_id, d.ders_kodu, d.ders_adi, d.kredi,
          (SELECT COUNT(*) FROM DersKayit dk WHERE dk.ders_id = d.ders_id) as ogrenci_sayisi
        FROM Ders d
        WHERE d.ogretmen_id = @id
        
        UNION
        
        SELECT DISTINCT d.ders_id, d.ders_kodu, d.ders_adi, d.kredi,
          (SELECT COUNT(*) FROM DersKayit dk WHERE dk.ders_id = d.ders_id) as ogrenci_sayisi
        FROM DersProgrami dp
        INNER JOIN Ders d ON dp.ders_id = d.ders_id
        WHERE dp.ogretmen_id = @id
        
        ORDER BY ders_kodu
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Derse kayıtlı öğrenciler
router.get('/ders-ogrenciler/:dersId', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { dersId } = req.params;
    
    const result = await pool.request()
      .input('dersId', sql.Int, dersId)
      .query(`
        SELECT o.*, dk.akademik_yil, dk.donem, b.bolum_adi
        FROM DersKayit dk
        INNER JOIN Ogrenci o ON dk.ogrenci_id = o.ogrenci_id
        LEFT JOIN Bolum b ON o.bolum_id = b.bolum_id
        WHERE dk.ders_id = @dersId
        ORDER BY o.ogrenci_no
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Not girişi - Sadece Vize, Final ve Bütünleme
// Başarı ve Harf notu SQL Trigger tarafından otomatik hesaplanacak
router.post('/not-gir', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { ders_id, ogrenci_id, ogretmen_id, vize_notu, final_notu, butunleme_notu, akademik_yil, donem } = req.body;
    
    // Vize ve Final kontrolü
    if (vize_notu === null || vize_notu === undefined || vize_notu === '') {
      return res.status(400).json({ success: false, message: 'Vize notu girilmelidir!' });
    }
    
    if (final_notu === null || final_notu === undefined || final_notu === '') {
      return res.status(400).json({ success: false, message: 'Final notu girilmelidir!' });
    }
    
    // Final < 30 ise bütünleme kontrolü
    if (parseFloat(final_notu) < 30) {
      if (butunleme_notu === null || butunleme_notu === undefined || butunleme_notu === '') {
        return res.status(400).json({ success: false, message: 'Final notu 30\'dan düşük olduğu için bütünleme notu girilmelidir!' });
      }
    }
    
    // Mevcut kayıt kontrolü
    const checkResult = await pool.request()
      .input('ders_id', sql.Int, ders_id)
      .input('ogrenci_id', sql.Int, ogrenci_id)
      .query(`
        SELECT not_id FROM Notlar 
        WHERE ders_id = @ders_id AND ogrenci_id = @ogrenci_id
      `);
    
    if (checkResult.recordset.length > 0) {
      // Güncelle - Sadece öğretmenin girdiği notlar
      await pool.request()
        .input('ders_id', sql.Int, ders_id)
        .input('ogrenci_id', sql.Int, ogrenci_id)
        .input('vize_notu', sql.Float, parseFloat(vize_notu))
        .input('final_notu', sql.Float, parseFloat(final_notu))
        .input('butunleme_notu', sql.Float, butunleme_notu ? parseFloat(butunleme_notu) : null)
        .query(`
          UPDATE Notlar 
          SET vize_notu = @vize_notu, 
              final_notu = @final_notu, 
              butunleme_notu = @butunleme_notu
          WHERE ders_id = @ders_id AND ogrenci_id = @ogrenci_id
        `);
    } else {
      // Yeni ekle - Sadece öğretmenin girdiği notlar
      await pool.request()
        .input('ders_id', sql.Int, ders_id)
        .input('ogrenci_id', sql.Int, ogrenci_id)
        .input('ogretmen_id', sql.Int, ogretmen_id)
        .input('akademik_yil', sql.VarChar, akademik_yil)
        .input('donem', sql.VarChar, donem)
        .input('vize_notu', sql.Float, parseFloat(vize_notu))
        .input('final_notu', sql.Float, parseFloat(final_notu))
        .input('butunleme_notu', sql.Float, butunleme_notu ? parseFloat(butunleme_notu) : null)
        .query(`
          INSERT INTO Notlar (ders_id, ogrenci_id, ogretmen_id, akademik_yil, donem, vize_notu, final_notu, butunleme_notu)
          VALUES (@ders_id, @ogrenci_id, @ogretmen_id, @akademik_yil, @donem, @vize_notu, @final_notu, @butunleme_notu)
        `);
    }
    
    res.json({ success: true, message: 'Not başarıyla kaydedildi! Başarı ve harf notu otomatik hesaplandı.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Mevcut notları getir
router.get('/notlar/:dersId', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { dersId } = req.params;
    
    const result = await pool.request()
      .input('dersId', sql.Int, dersId)
      .query(`
        SELECT n.*, o.ogrenci_id
        FROM Notlar n
        INNER JOIN Ogrenci o ON n.ogrenci_id = o.ogrenci_id
        WHERE n.ders_id = @dersId
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Devamsızlık ekleme
router.post('/devamsizlik-ekle', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { ders_id, ogrenci_id, devamsizlik_tarihi, akademik_yil, donem } = req.body;
    
    await pool.request()
      .input('ders_id', sql.Int, ders_id)
      .input('ogrenci_id', sql.Int, ogrenci_id)
      .input('devamsizlik_tarihi', sql.Date, devamsizlik_tarihi)
      .input('akademik_yil', sql.VarChar, akademik_yil)
      .input('donem', sql.VarChar, donem)
      .query(`
        INSERT INTO Devamsizlik (ders_id, ogrenci_id, devamsizlik_tarihi, akademik_yil, donem)
        VALUES (@ders_id, @ogrenci_id, @devamsizlik_tarihi, @akademik_yil, @donem)
      `);
    
    res.json({ success: true, message: 'Devamsızlık kaydedildi!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğretmen ders programı
router.get('/program/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT dp.*, d.ders_adi
        FROM DersProgrami dp
        INNER JOIN Ders d ON dp.ders_id = d.ders_id
        WHERE dp.ogretmen_id = @id
        ORDER BY 
          CASE dp.gun
            WHEN 'Pazartesi' THEN 1
            WHEN 'Salı' THEN 2
            WHEN 'Çarşamba' THEN 3
            WHEN 'Perşembe' THEN 4
            WHEN 'Cuma' THEN 5
          END,
          dp.baslangic_saati
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğretmenin sınavları
router.get('/sinavlar/:id', async (req, res) => {
  try {
    const pool = await poolPromise;
    const { id } = req.params;
    
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`
        SELECT 
          s.sinav_id,
          s.ders_id,
          d.ders_kodu,
          d.ders_adi,
          s.sinav_turu,
          s.sinav_tarihi,
          s.sinav_suresi,
          s.sinav_yeri,
          s.akademik_yil,
          s.donem,
          COUNT(DISTINCT dk.ogrenci_id) AS kayitli_ogrenci_sayisi
        FROM Sinav s
        INNER JOIN Ders d ON s.ders_id = d.ders_id
        LEFT JOIN DersKayit dk ON d.ders_id = dk.ders_id
        WHERE d.ogretmen_id = @id
        GROUP BY s.sinav_id, s.ders_id, d.ders_kodu, d.ders_adi, s.sinav_turu, 
                 s.sinav_tarihi, s.sinav_suresi, s.sinav_yeri, s.akademik_yil, s.donem
        ORDER BY s.sinav_tarihi ASC
      `);
    
    res.json({ success: true, data: result.recordset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});


module.exports = router;