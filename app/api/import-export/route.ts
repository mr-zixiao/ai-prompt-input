import {NextRequest, NextResponse} from 'next/server';
import {serverStorage} from '@/lib/server-storage';

/**
 * GET /api/import-export
 * 导出所有数据
 */
export async function GET() {
    const jsonData = await serverStorage.exportData();
    return new NextResponse(jsonData, {
        headers: {
            'Content-Type': 'application/json',
            'Content-Disposition': 'attachment; filename="prompt-input-export.json"',
        },
    });
}

/**
 * POST /api/import-export
 * 导入数据
 * Body: JSON string
 */
export async function POST(request: NextRequest) {
    try {
        const jsonData = await request.text();
        const result = await serverStorage.importData(jsonData);
        return NextResponse.json(result);
    } catch {
        return NextResponse.json(
            {success: false, message: '导入失败：文件格式错误'},
            {status: 400}
        );
    }
}
