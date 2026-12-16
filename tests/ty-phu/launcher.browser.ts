import {test,expect,type Page} from '@playwright/test';
import {mockSupabase} from '../auth/backend';

const board=(page:Page)=>page.frameLocator('iframe[title="Cờ Tỷ Phú Online"]');
async function launch(page:Page) {
  await page.locator('#btn-play-ty-phu-online').click();
  const game=board(page);
  await expect(game.locator('#online')).toBeVisible({timeout:60000});
  await expect(game.locator('#loading')).toBeHidden();
  return game;
}
async function exit(page:Page) {
  await page.locator('#btn-game-exit').click();
  await page.locator('#btn-exit-confirm').click();
  await expect(page.locator('#game-library')).toBeVisible();
}

test('Godot loads on demand, pauses and restores local play',async({page,context},info)=>{
  await mockSupabase().install(context);
  const wasm:string[]=[];
  const hostedBoards:string[]=[];
  page.on('request',req=>{if(req.isNavigationRequest() && req.url().includes('/standalone/ty-phu-online/')) hostedBoards.push(req.url());});
  page.on('request',req=>{if(req.url().endsWith('/board.wasm')) wasm.push(req.url());});
  await page.goto('/');
  await expect(page.locator('#game-card-ty-phu-online')).toBeVisible();
  expect(wasm).toHaveLength(0);
  const game=await launch(page);
  expect(wasm.length).toBeGreaterThan(0);
  expect(hostedBoards).toEqual([]);
  await game.locator('#start button').click();
  await expect(game.locator('#round')).toContainText('VÒNG');
  await page.screenshot({path:info.outputPath('board.png')});
  await page.locator('#btn-game-pause').click();
  await expect(game.locator('body')).toHaveJSProperty('inert',true);
  await page.locator('#btn-game-pause').click();
  await expect(game.locator('body')).toHaveJSProperty('inert',false,{timeout:10000});
  await exit(page);
  await launch(page);
  await game.locator('#resume').click();
  await expect(game.locator('#round')).toContainText('VÒNG');
  await exit(page);
});

test('switching from guest to account keeps both saved games separate',async({page,context})=>{
  const backend=mockSupabase();
  const id='10000000-0000-4000-8000-000000000003';
  const email='typhu@example.test', password='BoardPlayer123!';
  backend.users.set(id,{id,email,password,is_anonymous:false,confirmed:true,user_metadata:{}});
  await backend.install(context);
  await page.goto('/');
  const game=await launch(page);
  await game.locator('#start button').click();
  await expect(game.locator('#round')).toContainText('VÒNG');
  await exit(page);
  const saved=(owner:string)=>page.evaluate(owner=>localStorage.getItem('arcadex:typhu:'+owner+':game'),owner);
  const guestSave=await saved('guest');
  expect(guestSave).toBeTruthy();
  await page.locator('#btn-header-login').click();
  await page.locator('#input-login-identifier').fill(email);
  await page.locator('#input-login-password').fill(password);
  await page.locator('#btn-submit-login').click();
  const name=page.locator('#input-setup-name');
  await expect(name.or(page.locator('#game-library'))).toBeVisible();
  if(await name.isVisible()){
    await name.fill('Board Player');
    await page.locator('#btn-complete-profile').click();
  }
  await launch(page);
  await expect(game.locator('#resume')).toHaveCount(0);
  await game.locator('#start button').click();
  await expect(game.locator('#round')).toContainText('VÒNG');
  await exit(page);
  expect(await saved(id)).toBeTruthy();
  expect(await saved('guest')).toBe(guestSave);
});

test('two launcher clients start a room, sync a roll and reconnect',async({page,browser},info)=>{
  const guest=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try {
    for(const client of [page,guest]){
      await mockSupabase().install(client.context());
      await client.goto('/');
      await (await launch(client)).locator('#online').click();
    }
    const a=board(page), b=board(guest);
    await a.locator('#create-room').click();
    await expect(a.locator('#code')).toHaveText(/^[A-Z0-9]{6}$/);
    await b.locator('#invite').fill(await a.locator('#code').innerText());
    await b.locator('#join-room').click();
    await expect(a.locator('#members > div')).toHaveCount(2);
    await expect(a.locator('.lobby')).toContainText('60 giây');
    await expect(b.locator('#members > div')).toHaveCount(2);
    await expect(b.locator('#begin')).toHaveCount(0);
    await a.locator('#begin').click();
    const seat=b.locator('#room-status');
    await expect(seat).toHaveAttribute('data-seat','1',{timeout:15000});
    await expect(a.locator('#room-status')).toHaveAttribute('data-seat','0');
    await guest.screenshot({path:info.outputPath('phone.png')});
    const roll=(page:Page)=>board(page).getByRole('button',{name:/Tung xúc xắc/});
    await expect.poll(async()=>Number(await roll(page).isVisible())+Number(await roll(guest).isVisible())).toBe(1);
    await (await roll(page).isVisible()?roll(page):roll(guest)).click();
    await expect(seat).toHaveAttribute('data-revision','1',{timeout:15000});
    await expect(a.locator('#room-status')).toHaveAttribute('data-revision','1',{timeout:15000});
    await guest.context().setOffline(true);
    await expect(seat).toContainText('Mất kết nối');
    await guest.context().setOffline(false);
    await expect(seat).toContainText('Bạn là Người 2',{timeout:10000});
    await expect(seat).toHaveAttribute('data-revision','1');
    await exit(guest);
    await guest.locator('#btn-play-ty-phu-online').click();
    await expect(seat).toHaveAttribute('data-seat','1',{timeout:60000});
    await expect(seat).toHaveAttribute('data-revision','1');
  } finally {await guest.close();}
});
