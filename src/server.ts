import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import routesTenant from "./routes/saas/index";


dotenv.config();

const server = express();

server.use(routesTenant);

server.use(cors());
server.use(express.json());

server.listen(process.env.PORT);
console.log(`Server is running on port ${process.env.PORT}`);

export default server;
