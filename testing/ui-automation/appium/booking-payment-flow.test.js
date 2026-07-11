const { remote } = require('webdriverio');

/**
 * Appium Test Template: Booking and Payment Flow
 * Menguji alur pembuatan booking klinik poli kesehatan mahasiswa 
 * serta penyelesaian pembayaran billing invoice secara otomatis.
 */
describe('Booking and Payment Flow Automation', () => {
  let driver;

  before(async () => {
    driver = await remote({
      path: '/wd/hub',
      port: 4723,
      capabilities: {
        platformName: 'Android',
        automationName: 'UiAutomator2',
        deviceName: 'Android Emulator',
        app: './mobile-app/build/app-release.apk',
        appPackage: 'com.anonymous.campushealthmobileapp',
        appActivity: '.MainActivity',
        noReset: true // skip login
      }
    });
  });

  after(async () => {
    if (driver) {
      await driver.deleteSession();
    }
  });

  it('Skenario: Pembuatan Booking Klinik dan generate invoice pembayaran', async () => {
    // 1. Pilih Poli Gigi dari list di dashboard
    const poliGigiCard = await driver.$('//android.widget.TextView[@text="Poli Gigi"]');
    await poliGigiCard.waitForDisplayed({ timeout: 10000 });
    await poliGigiCard.click();

    // 2. Isi input keluhan gigi
    const complaintInput = await driver.$('//android.widget.EditText[contains(@hint, "Keluhan")]');
    await complaintInput.waitForDisplayed({ timeout: 5000 });
    await complaintInput.setValue('Gigi geraham berlubang dan ngilu saat minum dingin');

    // 3. Masukkan tanggal kunjungan
    const dateInput = await driver.$('//android.widget.EditText[contains(@hint, "Tanggal")]');
    await dateInput.setValue('2026-07-20');

    // 4. Klik tombol "Buat Booking & Generate Struk"
    const submitBookingBtn = await driver.$('//android.widget.TextView[@text="Buat Booking & Generate Struk"]');
    await submitBookingBtn.click();

    // 5. Pastikan struk pembayaran berhasil di-generate
    const receiptHeader = await driver.$('//android.widget.TextView[@text="STRUK PEMBAYARAN"]');
    await receiptHeader.waitForDisplayed({ timeout: 10000 });
    expect(await receiptHeader.isDisplayed()).toBe(true);

    // 6. Verifikasi detail struk memiliki nomor invoice
    const invoiceIdText = await driver.$('//android.widget.TextView[contains(@text, "INV-")]');
    await invoiceIdText.waitForDisplayed({ timeout: 5000 });
    const invoiceVal = await invoiceIdText.getText();
    console.log(`[UI Automation] Invoice generated: ${invoiceVal}`);

    // 7. Kembali ke Dashboard
    const backBtn = await driver.$('~BackToDashboard');
    await backBtn.click();

    // 8. Klik Quick Action: Riwayat Pembayaran
    const paymentHistoryBtn = await driver.$('//android.widget.TextView[@text="Riwayat Pembayaran"]');
    await paymentHistoryBtn.waitForDisplayed({ timeout: 5000 });
    await paymentHistoryBtn.click();

    // 9. Pastikan item invoice yang baru saja dibuat terdaftar di list riwayat pembayaran
    const invoiceInHistory = await driver.$(`//android.widget.TextView[contains(@text, "${invoiceVal}")]`);
    await invoiceInHistory.waitForDisplayed({ timeout: 5000 });
    expect(await invoiceInHistory.isDisplayed()).toBe(true);
  });
});
