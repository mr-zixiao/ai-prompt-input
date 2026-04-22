import {NextRequest, NextResponse} from 'next/server';
import {serverStorage} from '@/lib/server-storage';
import type {GlobalVariables} from '@/lib/types';

/**
 * GET /api/global-variables
 * 获取所有全局变量
 */
export async function GET() {
    const variables = await serverStorage.getGlobalVariables();
    return NextResponse.json(variables);
}

/**
 * POST /api/global-variables
 * 设置单个全局变量
 * Body: { key: string, value: string }
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const {key, value} = body;

        if (typeof key !== 'string' || typeof value !== 'string') {
            return NextResponse.json(
                {error: 'Invalid parameters'},
                {status: 400}
            );
        }

        await serverStorage.setGlobalVariable(key, value);
        const variables = await serverStorage.getGlobalVariables();
        return NextResponse.json(variables);
    } catch {
        return NextResponse.json(
            {error: 'Invalid request body'},
            {status: 400}
        );
    }
}

/**
 * PUT /api/global-variables
 * 批量设置全局变量
 * Body: GlobalVariables
 */
export async function PUT(request: NextRequest) {
    try {
        const body = await request.json();
        const variables = body as GlobalVariables;

        // 清空现有变量
        await serverStorage.clearGlobalVariables();

        // 设置新变量
        for (const [key, data] of Object.entries(variables)) {
            await serverStorage.setGlobalVariable(key, data.value);
        }

        const updatedVariables = await serverStorage.getGlobalVariables();
        return NextResponse.json(updatedVariables);
    } catch {
        return NextResponse.json(
            {error: 'Invalid request body'},
            {status: 400}
        );
    }
}

/**
 * DELETE /api/global-variables
 * 清空所有全局变量
 */
export async function DELETE() {
    await serverStorage.clearGlobalVariables();
    return NextResponse.json({});
}
