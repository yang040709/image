const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

// 检查是否安装了sharp
try {
  require.resolve("sharp");
} catch (e) {
  console.error("错误: 请先安装sharp库: npm install sharp");
  process.exit(1);
}

// 压缩配置 - 狠狠压缩的设置
const COMPRESS_CONFIG = {
  quality: 30, // 质量设置为30%，大幅压缩
  compressionLevel: 9, // 最高压缩级别
  effort: 10, // 最高压缩努力程度
  palette: true, // 使用调色板优化
  colors: 128, // 限制颜色数量
  dither: 1.0, // 使用抖动
};

// 要压缩的目录
const COVER_DIR = "./cover";
const OUTPUT_DIR = "./cover_compressed";

// 确保输出目录存在
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// 获取所有PNG文件
const files = fs
  .readdirSync(COVER_DIR)
  .filter((file) => file.toLowerCase().endsWith(".png"));

console.log(`找到 ${files.length} 个PNG文件需要压缩`);

// 压缩函数
async function compressImage(inputPath, outputPath) {
  try {
    const originalStats = fs.statSync(inputPath);

    await sharp(inputPath)
      .png({
        quality: COMPRESS_CONFIG.quality,
        compressionLevel: COMPRESS_CONFIG.compressionLevel,
        effort: COMPRESS_CONFIG.effort,
        palette: COMPRESS_CONFIG.palette,
        colors: COMPRESS_CONFIG.colors,
        dither: COMPRESS_CONFIG.dither,
      })
      .toFile(outputPath);

    const compressedStats = fs.statSync(outputPath);
    const reduction = (
      ((originalStats.size - compressedStats.size) / originalStats.size) *
      100
    ).toFixed(2);

    console.log(
      `✓ ${path.basename(inputPath)}: ${(originalStats.size / 1024).toFixed(
        2
      )}KB → ${(compressedStats.size / 1024).toFixed(
        2
      )}KB (压缩率: ${reduction}%)`
    );

    return {
      originalSize: originalStats.size,
      compressedSize: compressedStats.size,
      reduction: parseFloat(reduction),
    };
  } catch (error) {
    console.error(`✗ 压缩失败 ${path.basename(inputPath)}:`, error.message);
    return null;
  }
}

// 主函数
async function main() {
  console.log("开始狠狠压缩图片...");
  console.log("压缩配置:", COMPRESS_CONFIG);
  console.log("---");

  let totalOriginalSize = 0;
  let totalCompressedSize = 0;
  const results = [];

  for (const file of files) {
    const inputPath = path.join(COVER_DIR, file);
    const outputPath = path.join(OUTPUT_DIR, file);

    const result = await compressImage(inputPath, outputPath);
    if (result) {
      totalOriginalSize += result.originalSize;
      totalCompressedSize += result.compressedSize;
      results.push(result);
    }
  }

  console.log("---");
  console.log("压缩完成!");
  console.log(
    `总计: ${(totalOriginalSize / 1024).toFixed(2)}KB → ${(
      totalCompressedSize / 1024
    ).toFixed(2)}KB`
  );
  console.log(
    `总体压缩率: ${(
      ((totalOriginalSize - totalCompressedSize) / totalOriginalSize) *
      100
    ).toFixed(2)}%`
  );
  console.log(`压缩后的文件保存在: ${OUTPUT_DIR}`);

  // 显示压缩统计
  if (results.length > 0) {
    const avgReduction =
      results.reduce((sum, r) => sum + r.reduction, 0) / results.length;
    const maxReduction = Math.max(...results.map((r) => r.reduction));
    const minReduction = Math.min(...results.map((r) => r.reduction));

    console.log(`平均压缩率: ${avgReduction.toFixed(2)}%`);
    console.log(`最高压缩率: ${maxReduction.toFixed(2)}%`);
    console.log(`最低压缩率: ${minReduction.toFixed(2)}%`);
  }
}

// 运行主函数
main().catch(console.error);
