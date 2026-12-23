// Prisma Studio only listens on container loopback; forward the published port to it.
/* eslint-disable @typescript-eslint/no-require-imports */
const net = require("node:net")

net
  .createServer((client) => {
    const upstream = net.connect(5555, "127.0.0.1")
    client.pipe(upstream).pipe(client)
    client.on("error", () => upstream.destroy())
    upstream.on("error", () => client.destroy())
  })
  .listen(5556, "0.0.0.0")
