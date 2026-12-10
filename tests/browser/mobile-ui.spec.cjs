const {test,expect}=require('@playwright/test');
for(const width of [320,375,390,430,768]){
  test(`public mobile refinement at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:844});
    await page.goto('/');
    await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
    await expect(page.locator('.home-hub-destinations a')).toHaveCount(3);
    for(const href of ['/shop','/events','/discover']) await expect(page.locator(`.home-hub-destinations a[href="${href}"]`)).toBeVisible();
    await expect(page.locator('.home-hub .marquee, .home-hub .statement, .home-hub .newsletter-band')).toHaveCount(0);
    expect(await page.locator('.home-hub-products .product-card').count()).toBeLessThanOrEqual(4);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
    await expect(page.locator('footer a[href="/studio#work-with-karma"]')).toHaveCount(1);
    await page.locator('.home-hub-destinations a[href="/discover"]').click();
    await expect(page).toHaveURL(/\/discover$/);
    await expect(page.locator('.discover-index a')).toHaveCount(3);
    await expect(page.locator('.discover-section')).toHaveCount(3);
    await expect(page.locator('#discover-artists')).toBeVisible();
    await expect(page.locator('#discover-stories')).toBeVisible();
    await expect(page.locator('#discover-studio')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
    await page.goto('/studio');
    await expect(page.getByRole('link',{name:'CREATOR STUDIO',exact:true})).toHaveAttribute('href','/account/creator');
    await page.locator('.studio-brief-link').click();
    await expect(page).toHaveURL(/#work-with-karma$/);
    await expect(page.locator('#work-with-karma form')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  });
}
