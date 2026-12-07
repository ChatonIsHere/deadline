// After `nest build`: loads the compiled app and fails if any service or controller has a
// constructor parameter with no recorded type. That's what an import loop does (bank → crews →
// chats → bank once left ChatsService without its BankService), and Nest then quietly injects
// undefined into an @Optional parameter instead of failing. The tests run without decorator
// metadata, so they can't see it; this runs in every build, the Docker image's included.
const path = require('node:path');

const root = path.resolve(__dirname, '..');
// Only so the config loads: nothing here connects to anything
process.chdir(path.join(root, 'dist'));
const placeholders = { PUBLIC_URL: 'http://localhost', DATABASE_URL: 'postgresql://check@localhost/check', DISCORD_TOKEN: 'check', DISCORD_CLIENT_ID: '0', DISCORD_CLIENT_SECRET: 'check', SESSION_SECRET: 'check-check-check-check-check-check' };
for (const [key, value] of Object.entries(placeholders)) process.env[key] ??= value;

require('reflect-metadata');
const { AppModule } = require(path.join(root, 'dist/app.module.js'));
const classes = [...(Reflect.getMetadata('providers', AppModule) ?? []), ...(Reflect.getMetadata('controllers', AppModule) ?? [])].map((p) => (typeof p === 'function' ? p : p.useClass)).filter(Boolean);
const problems = classes.flatMap((cls) => (Reflect.getMetadata('design:paramtypes', cls) ?? []).flatMap((type, i) => (type === undefined ? [`${cls.name}: constructor parameter ${i} has no type (an import loop?)`] : [])));
if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}
console.log(`Dependency check: ${classes.length} services and controllers wired.`);
process.exit(0);
