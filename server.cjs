process.env.NODE_ENV = "production";
process.env.NITRO_HOST = process.env.HOST || "0.0.0.0";
process.env.NITRO_PORT = process.env.PORT || "3000";
import("./.output/server/index.mjs").catch(error => {
  console.error(error);
  process.exit(1);
});
