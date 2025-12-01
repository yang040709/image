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

// 二次压缩配置 - 极端压缩，目标大小再减少2/3
const COMPRESS_CONFIG = {
  quality: 1, // 质量设置为1%，极低质量
  compressionLevel: 9, // 最高压缩级别
  effort: 10, // 最高压缩努力程度
  palette: true, // 使用调色板优化
  colors: 8, // 进一步限制颜色数量到8色（黑白+6色）
  dither: 1.0, // 使用抖动
  adaptiveFiltering: false, // 禁用自适应过滤
  force: true, // 强制转换
};

// 要压缩的目录 - 从cover2文件夹压缩到cover3文件夹
const COVER_DIR = "./cover2";
const OUTPUT_DIR = "./cover3";

// 确保输出目录存在
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// 获取所有PNG文件
const files = fs
  .readdirSync(COVER_DIR)
  .filter((file) => file.toLowerCase().endsWith(".png"));

console.log(`找到 ${files.length} 个PNG文件需要二次压缩`);

// 压缩函数
async function compressImage(inputPath, outputPath) {
  try {
    const originalStats = fs.statSync(inputPath);

    // 获取图片元数据
    const metadata = await sharp(inputPath).metadata();

    // 计算新尺寸 - 缩小到原尺寸的25%（从1024x1024降到256x256）
    const newWidth = Math.max(256, Math.floor(metadata.width * 0.25));
    const newHeight = Math.max(256, Math.floor(metadata.height * 0.25));

    await sharp(inputPath)
      .resize(newWidth, newHeight, {
        fit: "inside",
        withoutEnlargement: true,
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
  console.log("开始二次压缩图片...");
  console.log("目标: 文件大小再减少2/3");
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
  console.log("二次压缩完成!");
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

    // 计算目标达成情况
    const targetReduction = 66.67; // 2/3 ≈ 66.67%
    const achievedReduction =
      ((totalOriginalSize - totalCompressedSize) / totalOriginalSize) * 100;
    console.log(`目标压缩率: ${targetReduction.toFixed(2)}%`);
    console.log(`实际压缩率: ${achievedReduction.toFixed(2)}%`);

    if (achievedReduction >= targetReduction) {
      console.log("✅ 成功达成目标: 文件大小再减少超过2/3");
    } else {
      console.log("⚠️ 未完全达成目标，可能需要进一步调整压缩参数");
    }
  }
}

// 运行主函数
main().catch(console.error);
