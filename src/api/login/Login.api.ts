import instance from '../instance';
export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResponse {
    statusCode: number;
    statusMessage: string;
    data: {
        accessToken: string;
        expiresIn: number;
    };
}

export const postLogin = async (requestData: LoginRequest): Promise<LoginResponse> => {
    const response = await instance.post<LoginResponse>('auth/login', requestData);
    return response.data;
}

export const postLogout = async (): Promise<void> => {
    await instance.post('auth/logout');
}