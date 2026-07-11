const { remote } = require('webdriverio');

/**
 * Appium Test Template: Register and Login Flow
 * Menguji alur registrasi mahasiswa UMUKA menggunakan scan KTM 
 * dan dilanjutkan dengan login menggunakan akun yang baru terdaftar.
 */
describe('Register and Login Flow Automation', () => {
  let driver;

  before(async () => {
    // Konfigurasi driver Appium WebdriverIO
    driver = await remote({
      path: '/wd/hub',
      port: 4723,
      capabilities: {
        platformName: 'Android',
        automationName: 'UiAutomator2',
        deviceName: 'Android Emulator',
        app: './mobile-app/build/app-release.apk', // Path ke file APK build
        appPackage: 'com.anonymous.campushealthmobileapp',
        appActivity: '.MainActivity',
        noReset: false,
        autoGrantPermissions: true
      }
    });
  });

  after(async () => {
    if (driver) {
      await driver.deleteSession();
    }
  });

  it('Skenario 1: Registrasi akun mahasiswa baru menggunakan scan KTM', async () => {
    // 1. Klik tombol "Register" di halaman login
    const registerNavBtn = await driver.$('~Register'); // Accessibility ID atau testID
    await registerNavBtn.waitForDisplayed({ timeout: 10000 });
    await registerNavBtn.click();

    // 2. Klik tombol "Ambil Foto KTM" untuk membuka kamera
    const takePhotoBtn = await driver.$('//android.widget.TextView[@text="Ambil Foto KTM"]');
    await takePhotoBtn.waitForDisplayed({ timeout: 5000 });
    await takePhotoBtn.click();

    // 3. Simulasikan pengambilan foto di emulator (klik shutter button kamera default)
    const cameraShutter = await driver.$('//android.widget.ImageView[@content-desc="Shutter"]');
    if (await cameraShutter.isDisplayed()) {
      await cameraShutter.click();
      const cameraOk = await driver.$('//android.widget.ImageView[@content-desc="Done"]');
      await cameraOk.waitForDisplayed({ timeout: 5000 });
      await cameraOk.click();
    }

    // 4. Klik "Scan KTM Sekarang" untuk memicu OCR backend
    const scanKtmBtn = await driver.$('//android.widget.TextView[@text="SCAN KTM SEKARANG"]');
    await scanKtmBtn.waitForDisplayed({ timeout: 5000 });
    await scanKtmBtn.click();

    // 5. Tunggu pembacaan data selesai dan form terisi otomatis
    const nimInput = await driver.$('//android.widget.EditText[@text="NIM"]');
    await nimInput.waitForDisplayed({ timeout: 15000 }); // Menunggu proses OCR selesai

    // 6. Masukkan password baru
    const passwordInput = await driver.$('//android.widget.EditText[@password="true"]');
    await passwordInput.setValue('password123');

    // 7. Klik "Register Sekarang" untuk mendaftarkan akun ke Neon DB
    const registerSubmitBtn = await driver.$('//android.widget.TextView[@text="REGISTER SEKARANG"]');
    await registerSubmitBtn.click();

    // 8. Pastikan pop-up sukses muncul dan dialihkan ke login/dashboard
    const successPopup = await driver.$('//android.widget.TextView[contains(@text, "Berhasil")]');
    await successPopup.waitForDisplayed({ timeout: 5000 });
    const okBtn = await driver.$('//android.widget.Button[@text="OK"]');
    await okBtn.click();
  });

  it('Skenario 2: Login menggunakan akun mahasiswa yang baru didaftarkan', async () => {
    // 1. Isi form login
    const emailField = await driver.$('//android.widget.EditText[contains(@text, "email")]');
    await emailField.waitForDisplayed({ timeout: 5000 });
    await emailField.setValue('citra@student.ac.id');

    const passwordField = await driver.$('//android.widget.EditText[@password="true"]');
    await passwordField.setValue('password123');

    // 2. Klik tombol login
    const loginBtn = await driver.$('~LoginSubmitBtn');
    await loginBtn.click();

    // 3. Pastikan dialihkan ke Dashboard utama
    const dashboardHeader = await driver.$('//android.widget.TextView[@text="DASHBOARD KESEHATAN"]');
    await dashboardHeader.waitForDisplayed({ timeout: 10000 });
    expect(await dashboardHeader.isDisplayed()).toBe(true);
  });
});
