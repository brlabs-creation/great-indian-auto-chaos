import { env } from "./env";
import { createServer, logStartup } from "./server";

await createServer().listen(env.port);
logStartup();
