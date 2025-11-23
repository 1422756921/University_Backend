class AdmissionLetterGenerator {
    constructor() {
        this.form = document.getElementById('admissionForm');
        this.previewSection = document.getElementById('previewSection');
        this.admissionLetter = document.getElementById('admissionLetter');
        this.previewBtn = document.getElementById('previewBtn');
        this.generateBtn = document.getElementById('generateBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.printBtn = document.getElementById('printBtn');
        
        this.initEventListeners();
    }

    initEventListeners() {
        this.previewBtn.addEventListener('click', () => this.previewLetter());
        this.generateBtn.addEventListener('click', () => this.generateLetter());
        this.downloadBtn.addEventListener('click', () => this.downloadImage());
        this.printBtn.addEventListener('click', () => this.printLetter());
        
        // 学生姓名输入限制（最多8位）
        const studentNameInput = document.getElementById('studentName');
        
        studentNameInput.addEventListener('input', (e) => {
            let value = e.target.value;
            // 限制最多8位字符
            if (value.length > 8) {
                value = value.substring(0, 8);
            }
            e.target.value = value;
        });
        
        studentNameInput.addEventListener('paste', (e) => {
            e.preventDefault();
            let paste = (e.clipboardData || window.clipboardData).getData('text');
            // 限制最多8位字符
            if (paste.length > 8) {
                paste = paste.substring(0, 8);
            }
            e.target.value = paste;
        });
        
        // 英文姓名输入限制和自动转换大写（最多32位）
        const studentNameEnInput = document.getElementById('studentNameEn');
        
        // 限制只能输入英文字母和空格，最多32位
        studentNameEnInput.addEventListener('input', (e) => {
            let value = e.target.value;
            // 只保留英文字母和空格
            value = value.replace(/[^a-zA-Z\s]/g, '');
            // 转换为大写
            value = value.toUpperCase();
            // 限制最多32位字符
            if (value.length > 32) {
                value = value.substring(0, 32);
            }
            e.target.value = value;
        });
        
        // 防止粘贴非英文内容
        studentNameEnInput.addEventListener('paste', (e) => {
            e.preventDefault();
            let paste = (e.clipboardData || window.clipboardData).getData('text');
            // 只保留英文字母和空格
            paste = paste.replace(/[^a-zA-Z\s]/g, '');
            // 转换为大写
            paste = paste.toUpperCase();
            // 限制最多32位字符
            if (paste.length > 32) {
                paste = paste.substring(0, 32);
            }
            e.target.value = paste;
        });
        
        // 身份证号/护照号输入限制（最多20位）
        const idNumberInput = document.getElementById('idNumber');
        
        // 限制只能输入数字和字母，最多20位
        idNumberInput.addEventListener('input', (e) => {
            let value = e.target.value;
            // 只保留数字和字母
            value = value.replace(/[^a-zA-Z0-9]/g, '');
            // 转换为大写
            value = value.toUpperCase();
            // 限制最多20位字符
            if (value.length > 20) {
                value = value.substring(0, 20);
            }
            e.target.value = value;
        });
        
        // 防止粘贴非法内容
        idNumberInput.addEventListener('paste', (e) => {
            e.preventDefault();
            let paste = (e.clipboardData || window.clipboardData).getData('text');
            // 只保留数字和字母
            paste = paste.replace(/[^a-zA-Z0-9]/g, '');
            // 转换为大写
            paste = paste.toUpperCase();
            // 限制最多20位字符
            if (paste.length > 20) {
                paste = paste.substring(0, 20);
            }
            e.target.value = paste;
        });
    }

    getFormData() {
        const formData = new FormData(this.form);
        const data = {};
        
        for (let [key, value] of formData.entries()) {
            data[key] = value;
        }
        
        return data;
    }

    validateForm() {
        const requiredFields = ['studentName', 'studentNameEn', 'idNumber', 'major', 'degree', 'education', 'admissionYear', 'semester', 'issueDate'];
        const data = this.getFormData();
        
        for (let field of requiredFields) {
            if (!data[field] || data[field].trim() === '') {
                alert(`请填写${this.getFieldLabel(field)}`);
                return false;
            }
        }
        
        return true;
    }

    getFieldLabel(field) {
        const labels = {
            'studentName': '学生姓名',
            'studentNameEn': '英文姓名',
            'idNumber': '身份证号/护照号',
            'major': '录取专业',
            'degree': '学位类型',
            'education': '学历类型',
            'admissionYear': '入学年份',
            'semester': '入学学期',
            'issueDate': '录取通知书发出日期'
        };
        return labels[field] || field;
    }

    async generateLetterHTML(data) {
        const issueDate = new Date(data.issueDate).toLocaleDateString('zh-CN');
        const admissionNumber = this.generateAdmissionNumber();
        
        return `
            <!-- 波浪形花边 -->
            <div class="wave-border top"></div>
            <div class="wave-border bottom"></div>
            <div class="wave-border left"></div>
            <div class="wave-border right"></div>
            
            ${this.generateMultipleWatermarks()}
            <div class="letter-content">
                <div class="letter-header">
                    <img src="images/favicon.ico" alt="校徽" class="letter-logo">
                    <h1 class="letter-title">移动大学</h1>
                    <p class="letter-subtitle">University of Move</p>
                    <p style="margin-top: 10px; color: #666;">www.mv.edu.kg</p>
                </div>

                <div style="text-align: center; margin: 30px 0; grid-column: 1 / -1;">
                    <h2 style="color: #8B4513; font-size: 2.5rem; font-weight: bold;">录取通知书</h2>
                    <p style="color: #666; font-size: 1.2rem; margin-top: 10px;">ADMISSION LETTER</p>
                </div>

                <div class="student-info" style="margin-bottom: 30px;">
                    <h3 style="color: #8B4513; margin-bottom: 15px; font-size: 1.3rem;">学生信息 Student Information</h3>
                    <p><strong>录取通知书编号：</strong>${admissionNumber}</p>
                    <p><strong>学生姓名：</strong>${data.studentName}</p>
                    <p><strong>英文姓名：</strong>${data.studentNameEn}</p>
                    <p><strong>身份证号/护照号：</strong>${data.idNumber}</p>
                </div>

                <div class="student-info" style="margin-bottom: 30px;">
                    <h3 style="color: #8B4513; margin-bottom: 15px; font-size: 1.3rem;">录取信息 Admission Information</h3>
                    <p><strong>录取类型：</strong>${data.degree}${data.education}</p>
                    <p><strong>录取专业：</strong>${data.major}</p>
                    <p><strong>入学时间：</strong>${data.admissionYear}年${data.semester}</p>
                    <p><strong>通知书编号：</strong>${admissionNumber}</p>
                </div>
                
                <div style="margin: 30px 0; font-size: 1.1rem; line-height: 2; color: #333; grid-column: 1 / -1;">
                    <p style="text-indent: 2em;">
                        经我校招生委员会审核，您已被正式录取为我校 
                        <strong style="color: #8B4513;">${data.major}</strong> 专业 ${data.admissionYear}级 <strong style="color: #8B4513;">${data.degree}${data.education}</strong>。
                    </p>
                    
                    <p style="text-indent: 2em; margin-top: 20px;">
                        请您按照入学须知的要求，准时到校报到注册。如有疑问，请联系我校招生办公室
                    </p>
                    
                    <p style="text-indent: 2em; margin-top: 20px;">
                        祝贺您成为移动大学的一员，期待您在我校的学习生涯中取得优异成绩！
                    </p>
                </div>

                <div class="signature-section">
                    <div class="signature-item">
                        <div class="signature-line"></div>
                        <p>QINGYUNYIXI</p>
                        <p style="font-size: 0.9rem; color: #666;">Director of Admissions</p>
                    </div>
                    <div class="signature-item">
                        <div class="signature-line"></div>
                        <p>QINGYUNYIXI</p>
                        <p style="font-size: 0.9rem; color: #666;">President</p>
                    </div>
                    <div class="qr-section">
                        <canvas id="qrcode-${data.idNumber}" class="qr-code"></canvas>
                        <div class="qr-text">真伪查询</div>
                    </div>
                </div>

                <div style="text-align: right; margin-top: 40px; color: #333; position: relative; grid-column: 1 / -1;">
                    <img src="images/unio.png" alt="UNIO Logo" style="position: absolute; top: 50%; right: 0; transform: translateY(-50%); width: 120px; height: auto; opacity: 0.3; z-index: 1;">
                    <div style="position: relative; z-index: 2;">
                        <p>移动大学招生办公室</p>
                        <p>University of Move</p>
                        <p>Admissions Office</p>
                        <p style="margin-top: 10px;">${issueDate}</p>
                    </div>
                </div>

                <div style="margin-top: 30px; padding: 20px; background: #FAF6F0; border-radius: 8px; border-left: 4px solid #8B4513; position: relative; z-index: 2; grid-column: 1 / -1;">
                    <h4 style="color: #8B4513; margin-bottom: 10px;">重要提醒 Important Notice</h4>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                        <div>
                            <ul style="line-height: 1.6; color: #333;">
                                <li>请妥善保管此录取通知书，报到时需要出示原件</li>
                                <li>入学报到时间和地点详见入学须知</li>
                            </ul>
                        </div>
                        <div>
                            <ul style="line-height: 1.6; color: #333;">
                                <li>如需咨询，请访问学校官网：www.mv.edu.kg</li>
                                <li>Please keep this admission letter safe and present the original when registering</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    generateAdmissionNumber() {
        const year = new Date().getFullYear();
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        return `PUC${year}${random}`;
    }
    
    generateMultipleWatermarks() {
        let watermarks = '';
        // 生成35个水印，确保不少于30个
        for (let i = 0; i < 35; i++) {
            const top = Math.random() * 90 + 5; // 5% 到 95%
            const left = Math.random() * 90 + 5; // 5% 到 95%
            const rotation = Math.random() * 60 - 30; // -30度到30度
            
            watermarks += `
                <div style="
                    position: absolute;
                    top: ${top}%;
                    left: ${left}%;
                    transform: translate(-50%, -50%) rotate(${rotation}deg);
                    font-size: 0.6rem;
                    color: rgba(139, 69, 19, 0.05);
                    font-weight: normal;
                    z-index: 0;
                    pointer-events: none;
                    letter-spacing: 1px;
                    opacity: 0.7;
                    user-select: none;
                ">移动大学</div>
            `;
        }
        return watermarks;
    }



    async previewLetter() {
        if (!this.validateForm()) {
            return;
        }

        const data = this.getFormData();
        const letterHTML = await this.generateLetterHTML(data);
        
        this.admissionLetter.innerHTML = letterHTML;
        this.previewSection.style.display = 'block';
        
        // 生成二维码
        setTimeout(() => {
            this.generateQRCode(data.idNumber);
        }, 100);
        
        // 滚动到预览区域
        this.previewSection.scrollIntoView({ behavior: 'smooth' });
    }

    async generateLetter() {
        if (!this.validateForm()) {
            return;
        }

        await this.previewLetter();
        
        // 显示成功消息
        this.showSuccessMessage('录取通知书生成成功！您可以预览、下载图片或打印。');
    }

    async downloadImage() {
        const element = this.admissionLetter;
        const formData = this.getFormData();
        const studentName = formData.studentName || 'unknown';
        const idNumber = formData.idNumber || 'unknown';
        const fileName = `${studentName}_${idNumber}`;
        
        try {
            // 设置A4纸尺寸（210mm x 297mm），使用150dpi
            const a4Width = 1240; // 210mm at 150dpi
            const a4Height = 1754; // 297mm at 150dpi
            
            // 保存原始样式
            const originalPosition = element.style.position;
            const originalZIndex = element.style.zIndex;
            const originalBackgroundColor = document.body.style.backgroundColor;
            
            // 临时设置元素样式，确保正确渲染
            element.style.position = 'relative';
            element.style.zIndex = '1000';
            document.body.style.backgroundColor = '#f5f5f5'; // 设置浅灰色背景，便于对比
            
            // 保存原始样式
            const originalWidth = element.style.width;
            const originalMinHeight = element.style.minHeight;
            
            // 获取元素的实际高度，减少额外边距
            const actualHeight = element.scrollHeight;
            
            // 设置精确的固定尺寸，确保所有内容可见
            const finalHeight = Math.max(a4Height, actualHeight + 20); // 减少额外边距
            element.style.width = a4Width + 'px';
            element.style.minHeight = finalHeight + 'px';
            
            // 使用更简单的配置，确保内容正确渲染
            const canvas = await html2canvas(element, {
                scale: 1.5, // 适中的缩放比例
                useCORS: true,
                backgroundColor: '#ffffff',
                width: a4Width,
                height: finalHeight, // 使用计算后的高度
                logging: false,
                x: 0,
                y: 0,
                scrollX: 0,
                scrollY: 0
            });
            
            // 恢复原始样式
            element.style.width = originalWidth;
            element.style.minHeight = originalMinHeight;
            
            // 恢复原始样式
            element.style.position = originalPosition;
            element.style.zIndex = originalZIndex;
            document.body.style.backgroundColor = originalBackgroundColor;
            
            // 转换为blob
            const blob = await new Promise(resolve => {
                canvas.toBlob(resolve, 'image/jpeg', 0.95);
            });
            
            // 保存到服务器端certificate文件夹
            await this.saveImageToServer(blob, fileName);
            
            // 同时提供浏览器下载
            const link = document.createElement('a');
            link.download = `${fileName}.jpg`;
            link.href = canvas.toDataURL('image/jpeg', 0.95);
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.showSuccessMessage(`图片已保存到certificate文件夹，文件名：${fileName}.jpg`);
        } catch (error) {
            console.error('图片生成失败:', error);
            alert('图片生成失败，请重试。');
        }
    }
    
    async saveImageToServer(blob, fileName) {
        try {
            const formData = new FormData();
            formData.append('image', blob, `${fileName}.jpg`);
            formData.append('filename', `${fileName}.jpg`);
            
            const response = await fetch('/save-image', {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error('服务器保存失败');
            }
            
            console.log('图片已保存到服务器certificate文件夹');
        } catch (error) {
            console.error('服务器保存失败:', error);
            // 即使服务器保存失败，也不影响用户下载
        }
    }

    printLetter() {
        window.print();
    }

    generateQRCode(idNumber) {
        const qrCanvas = document.getElementById(`qrcode-${idNumber}`);
        if (qrCanvas && typeof QRCode !== 'undefined') {
            // 固定的真伪查询页面地址
            const verifyUrl = 'https://select.mv.edu.kg/select';
            
            // 生成二维码
            QRCode.toCanvas(qrCanvas, verifyUrl, {
                width: 80,
                height: 80,
                margin: 1,
                color: {
                    dark: '#000000',
                    light: '#FFFFFF'
                }
            }, function (error) {
                if (error) {
                    console.error('二维码生成失败:', error);
                } else {
                    console.log('二维码生成成功，链接:', verifyUrl);
                }
            });
        }
    }

    showSuccessMessage(message) {
        // 创建成功提示 - 科技感版本
        const successDiv = document.createElement('div');
        successDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(15, 23, 42, 0.9);
            backdrop-filter: blur(10px);
            color: white;
            padding: 15px 20px;
            border-radius: 10px;
            border: 1px solid rgba(0, 255, 255, 0.5);
            box-shadow: 0 4px 12px rgba(0,0,0,0.3), 0 0 20px rgba(0, 255, 255, 0.2) inset;
            z-index: 1000;
            font-weight: 500;
            animation: slideInRight 0.5s ease forwards;
            max-width: 300px;
        `;
        successDiv.innerHTML = `
            <div style="display: flex; align-items: center;">
                <div style="width: 10px; height: 10px; background: rgba(46, 213, 115, 0.8); border-radius: 50%; margin-right: 10px; animation: pulse 2s infinite alternate;"></div>
                <div>${message}</div>
            </div>
        `;
        
        // 添加动画样式
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideInRight {
                0% {
                    transform: translateX(100%);
                    opacity: 0;
                }
                100% {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            
            @keyframes pulse {
                0% {
                    box-shadow: 0 0 0 0 rgba(46, 213, 115, 0.7);
                }
                70% {
                    box-shadow: 0 0 0 10px rgba(46, 213, 115, 0);
                }
                100% {
                    box-shadow: 0 0 0 0 rgba(46, 213, 115, 0);
                }
            }
        `;
        document.head.appendChild(style);
        
        document.body.appendChild(successDiv);
        
        // 3秒后自动移除
        setTimeout(() => {
            successDiv.style.animation = 'slideInRight 0.5s ease reverse';
            setTimeout(() => {
                if (successDiv.parentNode) {
                    successDiv.parentNode.removeChild(successDiv);
                }
            }, 500);
        }, 3000);
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    new AdmissionLetterGenerator();
    
    // 添加一些交互效果
    const inputs = document.querySelectorAll('input, select');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.style.transform = 'translateY(-2px)';
        });
        
        input.addEventListener('blur', function() {
            this.parentElement.style.transform = 'translateY(0)';
        });
    });
});

// 添加页面加载动画
window.addEventListener('load', () => {
    const elements = document.querySelectorAll('.header, .form-section');
    elements.forEach((el, index) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            el.style.transition = 'all 0.6s ease';
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
        }, index * 200);
    });
});