import { test, Page } from '@playwright/test';
import { Eyes, Target, Configuration } from '@applitools/eyes-playwright';

function createEyesInstance(testName: string): Eyes {
  const eyes = new Eyes();
  const config = new Configuration();
  config.setApiKey(process.env.APPLITOOLS_API_KEY);
  config.setAppName('SeaLand');
  config.setTestName(testName);
  eyes.setConfiguration(config);
  return eyes;
}

test.describe('Homepage Visual Tests - Applitools', () => {
  test('Homepage - Desktop Visual Check', async ({ page }) => {
    const eyes = createEyesInstance('Homepage - Desktop');

    try {
      // Navigate to homepage
      await page.goto('/', { waitUntil: 'networkidle' });

      // Set desktop viewport
      await page.setViewportSize({ width: 1920, height: 1080 });

      // Open eyes
      await eyes.open(page);

      // Capture full page
      console.log('Capturing desktop full page...');
      await eyes.check('Desktop - Full Page', Target.window().fully());

      // Capture above fold
      console.log('Capturing above fold...');
      await eyes.check('Desktop - Above Fold', Target.window());
    } finally {
      const results = await eyes.close(false);
      console.log('Desktop test results:', results);
    }
  });

  test('Homepage - Tablet Visual Check', async ({ page }) => {
    const eyes = createEyesInstance('Homepage - Tablet');

    try {
      // Navigate to homepage
      await page.goto('/', { waitUntil: 'networkidle' });

      // Set tablet viewport
      await page.setViewportSize({ width: 768, height: 1024 });

      // Open eyes
      await eyes.open(page);

      // Capture full page
      console.log('Capturing tablet full page...');
      await eyes.check('Tablet - Full Page', Target.window().fully());
    } finally {
      const results = await eyes.close(false);
      console.log('Tablet test results:', results);
    }
  });

  test('Homepage - Mobile Visual Check', async ({ page }) => {
    const eyes = createEyesInstance('Homepage - Mobile');

    try {
      // Navigate to homepage
      await page.goto('/', { waitUntil: 'networkidle' });

      // Set mobile viewport (iPhone 12)
      await page.setViewportSize({ width: 390, height: 844 });

      // Open eyes
      await eyes.open(page);

      // Capture full page
      console.log('Capturing mobile full page...');
      await eyes.check('Mobile - Full Page', Target.window().fully());
    } finally {
      const results = await eyes.close(false);
      console.log('Mobile test results:', results);
    }
  });
});
