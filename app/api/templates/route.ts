import {NextRequest, NextResponse} from 'next/server';
import {serverStorage} from '@/lib/server-storage';
import type {PromptTemplate} from '@/lib/types';

/**
 * GET /api/templates
 * 获取所有模板
 */
export async function GET() {
    const templates = await serverStorage.getTemplates();
    // 禁用缓存确保获取最新数据
    return NextResponse.json(templates, {
        headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
    });
}

/**
 * POST /api/templates
 * 创建新模板
 * Body: Omit<PromptTemplate, 'id' | 'createdAt' | 'updatedAt'>
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        // 验证必填字段
        if (!body.title || typeof body.title !== 'string') {
            return NextResponse.json(
                {error: 'Title is required'},
                {status: 400}
            );
        }

        const template = await serverStorage.createTemplate({
            title: body.title,
            content: body.content || '',
            variables: body.variables || [],
        });

        return NextResponse.json(template, {status: 201});
    } catch {
        return NextResponse.json(
            {error: 'Invalid request body'},
            {status: 400}
        );
    }
}
