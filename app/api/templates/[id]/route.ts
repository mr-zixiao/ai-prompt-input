import {NextRequest, NextResponse} from 'next/server';
import {serverStorage} from '@/lib/server-storage';
import type {PromptTemplate} from '@/lib/types';

type RouteContext = {
    params: Promise<{id: string}>;
};

/**
 * GET /api/templates/:id
 * 获取单个模板
 */
export async function GET(request: NextRequest, {params}: RouteContext) {
    const {id} = await params;
    const template = await serverStorage.getTemplate(id);

    if (!template) {
        return NextResponse.json(
            {error: 'Template not found'},
            {status: 404}
        );
    }

    return NextResponse.json(template);
}

/**
 * PUT /api/templates/:id
 * 更新模板
 * Body: Partial<Omit<PromptTemplate, 'id' | 'createdAt'>>
 */
export async function PUT(request: NextRequest, {params}: RouteContext) {
    const {id} = await params;

    try {
        const body = await request.json();
        // 只包含请求中提供的字段，避免将未提供的字段设置为 undefined
        const updates: Partial<Omit<PromptTemplate, 'id' | 'createdAt'>> = {};
        if (body.title !== undefined) updates.title = body.title;
        if (body.content !== undefined) updates.content = body.content;
        if (body.variables !== undefined) updates.variables = body.variables;

        const template = await serverStorage.updateTemplate(id, updates);

        if (!template) {
            return NextResponse.json(
                {error: 'Template not found'},
                {status: 404}
            );
        }

        return NextResponse.json(template);
    } catch {
        return NextResponse.json(
            {error: 'Invalid request body'},
            {status: 400}
        );
    }
}

/**
 * DELETE /api/templates/:id
 * 删除模板
 */
export async function DELETE(request: NextRequest, {params}: RouteContext) {
    const {id} = await params;
    const success = await serverStorage.deleteTemplate(id);

    if (!success) {
        return NextResponse.json(
            {error: 'Template not found'},
            {status: 404}
        );
    }

    return NextResponse.json({success: true});
}
