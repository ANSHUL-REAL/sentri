const assert=require('node:assert/strict');
const {inspectLink,inspectText}=require('../js/inspect');
for(const raw of ['', 'javascript:alert(0)', 'file:///tmp', 'https://', 'bad host','https://-invalid.test','https://invalid..test'])assert.match(inspectLink(raw).title,/Cannot/);
for(const raw of ['http://example.org','https://bit.ly/demo','https://example.org@other.example','https://example.org/file.apk','https://127.0.0.1','https://example.org/?next=https://example.com','https://éxample.org'])assert.match(inspectLink(raw).title,/Review/);
assert.equal(inspectLink('https://example.org').title,'No obvious URL warnings');
assert.equal(inspectLink('https://example.org@other.example').lines[0],'Host · other.example');
assert.equal(inspectText('Urgent KYC. Send your OTP').lines.length,4);
assert.match(inspectText('ओटीपी').title,/Review/);
assert.match(inspectText('Hello there').title,/No matching/);

for(const text of ['Meet me for hotpot','The road was unblocked','Installed yesterday','This is a footpath'])
  assert.match(inspectText(text).title,/No matching/,text);
for(const text of ['Share your passcode','Please share the login code','Forward your one-time password','Send verification code','OTP123456','UPI PIN','Share security-code','Sign-in code'])
  assert.match(inspectText(text).lines[0],/codes or credentials/,text);
for(const text of ['Install this app','Your service is expiring','Account suspended','Act urgently'])
  assert.match(inspectText(text).title,/Review/,text);

assert.match(inspectLink('https://example.org/'+'a'.repeat(8200)).title,/too long/);
assert.match(inspectText('a'.repeat(8193)+' OTP').title,/too long/);
for (const raw of ['https://example.org/item%2eapk','https://example.org/?f=update.apk','https://example.org/%E2%80%AEfile','https://example.org/%zz'])
  assert.match(inspectLink(raw).title,/Review/,raw);
