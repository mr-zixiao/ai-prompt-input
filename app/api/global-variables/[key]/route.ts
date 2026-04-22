import {NextRequest, NextResponse} from 'next/server';
import {serverStorage} from '@/lib/server-storage';

/**
 * DELETE /api/global-variables/:key
 * 删除单个全局变量
 */
export async function DELETE(
    request: NextRequest,
    {params}: {params: Promise<{key: string}>}
) {
    const {key} = await params;
    await serverStorage.deleteGlobalVariable(key);
    return NextResponse.json({success: true});
}
