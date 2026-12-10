import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const asJpeg = { contentType: 'image/jpeg' };
let env;

before(async () => {
    env = await initializeTestEnvironment({
        projectId: 'tracet-rules-test',
        storage: { rules: readFileSync(new URL('./storage.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 9199 },
    });
});

after(() => env.cleanup());

const storageFor = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).storage();

test('a user can upload a photo to their own folders', async () => {
    for (const folder of ['profiles', 'pins', 'chat'])
        await assertSucceeds(storageFor('alice').ref(`${folder}/alice/a.jpg`).put(jpeg, asJpeg));
});

test('a user cannot upload into someone else\'s folder', async () => {
    await assertFails(storageFor('alice').ref('pins/bob/a.jpg').put(jpeg, asJpeg));
});

test('only the known folders accept uploads', async () => {
    await assertFails(storageFor('alice').ref('backups/alice/a.jpg').put(jpeg, asJpeg));
    await assertFails(storageFor('alice').ref('alice.jpg').put(jpeg, asJpeg));
});

test('only JPEG images under 10 MB are accepted', async () => {
    await assertFails(storageFor('alice').ref('pins/alice/a.html').put(jpeg, { contentType: 'text/html' }));
    await assertFails(storageFor('alice').ref('pins/alice/big.jpg').put(new Uint8Array(10 * 1024 * 1024), asJpeg));
});

test('signed-out visitors can neither read nor write', async () => {
    await env.withSecurityRulesDisabled((ctx) => ctx.storage().ref('pins/alice/seed.jpg').put(jpeg, asJpeg));
    await assertFails(storageFor(null).ref('pins/alice/seed.jpg').getDownloadURL());
    await assertFails(storageFor(null).ref('pins/anon/a.jpg').put(jpeg, asJpeg));
});

test('only the owner can delete their file', async () => {
    await env.withSecurityRulesDisabled((ctx) => ctx.storage().ref('pins/alice/keep.jpg').put(jpeg, asJpeg));
    await assertFails(storageFor('bob').ref('pins/alice/keep.jpg').delete());
    await assertSucceeds(storageFor('alice').ref('pins/alice/keep.jpg').delete());
});

test('a signed-in user can open a photo but only list their own folder', async () => {
    await env.withSecurityRulesDisabled((ctx) => ctx.storage().ref('pins/alice/shared.jpg').put(jpeg, asJpeg));
    await assertSucceeds(storageFor('bob').ref('pins/alice/shared.jpg').getDownloadURL());
    await assertFails(storageFor('bob').ref('pins/alice').listAll());
    await assertFails(storageFor('bob').ref('chat/alice').listAll());
    await assertSucceeds(storageFor('alice').ref('pins/alice').listAll());
});
