// 生成PWA图标工具
// 这个脚本会从源图片生成所有需要的图标尺寸

const fs = require('fs');
const path = require('path');

console.log('==================================================');
console.log('          PWA图标生成工具');
console.log('==================================================');
console.log('');

// 检查是否安装了sharp库
let sharp;
try {
    sharp = require('sharp');
} catch (error) {
    console.log('❌ 未检测到sharp库！');
    console.log('');
    console.log('请先安装sharp库：');
    console.log('   npm install sharp');
    console.log('');
    console.log('然后重新运行此脚本');
    process.exit(1);
}

// 需要生成的图标尺寸
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

// 源图片路径
const sourceImage = 'source-icon.png';

// 检查源图片是否存在
if (!fs.existsSync(sourceImage)) {
    console.log('❌ 找不到源图片！');
    console.log('');
    console.log('请准备一个正方形图片（推荐1024x1024）');
    console.log('命名为：source-icon.png');
    console.log('放在项目根目录');
    console.log('');
    console.log('提示：');
    console.log('- 图片应该是正方形');
    console.log('- 推荐尺寸：1024x1024 或 512x512');
    console.log('- 支持格式：PNG, JPG');
    console.log('- 图案应该居中，四周留白');
    process.exit(1);
}

console.log('✅ 找到源图片：' + sourceImage);
console.log('');

// 生成图标
async function generateIcons() {
    console.log('开始生成图标...');
    console.log('');

    for (const size of sizes) {
        const outputFile = `icon-${size}x${size}.png`;
        
        try {
            await sharp(sourceImage)
                .resize(size, size, {
                    fit: 'contain',
                    background: { r: 102, g: 126, b: 234, alpha: 1 } // #667eea
                })
                .png()
                .toFile(outputFile);
            
            console.log(`✅ 生成：${outputFile}`);
        } catch (error) {
            console.log(`❌ 失败：${outputFile} - ${error.message}`);
        }
    }

    console.log('');
    console.log('==================================================');
    console.log('          图标生成完成！');
    console.log('==================================================');
    console.log('');
    console.log('📝 下一步：');
    console.log('1. 检查生成的图标');
    console.log('2. 重启服务器');
    console.log('3. 手机访问并添加到主屏幕');
    console.log('4. 图标会自动显示！');
    console.log('');
}

// 执行生成
generateIcons().catch(error => {
    console.error('❌ 生成失败：', error);
    process.exit(1);
});