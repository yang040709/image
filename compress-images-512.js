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

// 压缩配置 - 适中压缩，调整为512x512
const COMPRESS_CONFIG = {
  quality: 70, // 质量设置为70%，适中质量
  compressionLevel: 6, // 中等压缩级别
  effort: 7, // 中等压缩努力程度
  palette: false, // 不使用调色板优化（保持真彩色）
  colors: 256, // 保持256色
  dither: 0, // 不使用抖动
  adaptiveFiltering: true, // 启用自适应过滤
};

// 要压缩的目录 - 从cover_compressed文件夹压缩到cover4文件夹
const COVER_DIR = "./cover_compressed";
const OUTPUT_DIR = "./cover4";

// 确保输出目录存在
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// 获取所有PNG文件
const files = fs
  .readdirSync(COVER_DIR)
  .filter((file) => file.toLowerCase().endsWith(".png"));

console.log(`找到 ${files.length} 个PNG文件需要压缩到512x512`);

// 压缩函数
async function compressImage(inputPath, outputPath) {
  try {
    const originalStats = fs.statSync(inputPath);

    // 获取图片元数据
    const metadata = await sharp(inputPath).metadata();

    // 计算新尺寸 - 调整为512x512，保持宽高比
    let newWidth, newHeight;
    if (metadata.width > metadata.height) {
      // 横向图片
      newWidth = 512;
      newHeight = Math.round((512 / metadata.width) * metadata.height);
    } else {
      // 纵向图片或正方形
      newHeight = 512;
      newWidth = Math.round((512 / metadata.height) * metadata.width);
    }

    // 确保最小尺寸为1
    newWidth = Math.max(1, newWidth);
    newHeight = Math.max(1, newHeight);

    await sharp(inputPath)
      .resize(newWidth, newHeight, {
        fit: "contain",
        background: { r: 255, g: 255, b: 255, alpha: 1 }, // 白色背景
        withoutEnlargement: false, // 允许放大（小图片放大到512）
        kernel: sharp.kernel.lanczos3,
      })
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
      )}KB (压缩率: ${reduction}%) [尺寸: ${metadata.width}x${
        metadata.height
      } → ${newWidth}x${newHeight}]`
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
  console.log("开始压缩图片到512x512...");
  console.log("目标: 调整图片尺寸到512x512，适中压缩");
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

    // 检查是否所有图片都接近512x512
    console.log("所有图片已调整为接近512x512的尺寸");
  }
}

// 运行主函数
main().catch(console.error);
