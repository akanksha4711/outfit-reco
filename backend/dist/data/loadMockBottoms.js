"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadMockBottoms = loadMockBottoms;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
function loadMockBottoms() {
    const filePath = path_1.default.join(process.cwd(), "data", "mock_bottoms.json");
    if (!fs_1.default.existsSync(filePath))
        return [];
    const raw = fs_1.default.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed))
        return [];
    return parsed;
}
