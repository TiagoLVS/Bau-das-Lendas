from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

# Política única de senha (cadastro, troca e recuperação): 10 a 128 caracteres.
NovaSenha = Annotated[str, Field(min_length=10, max_length=128)]
# Senha atual só para conferência: não aplica a política (só o teto de tamanho).
SenhaAtual = Annotated[str, Field(min_length=1, max_length=128)]


class Login(BaseModel):
    model_config = ConfigDict(extra='forbid')
    email: EmailStr = Field(max_length=254)
    password: NovaSenha

    @field_validator('email')
    @classmethod
    def normalize_email(cls, value):
        return value.lower()


class Register(Login):
    username: str = Field(min_length=2, max_length=80)

    @field_validator('username')
    @classmethod
    def validate_name(cls, value):
        value = value.strip()
        if len(value) < 2:
            raise ValueError('Nome precisa ter ao menos dois caracteres.')
        return value


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    username: str
    email: str


class EmptyDraw(BaseModel):
    model_config = ConfigDict(extra='forbid')


class _ComNovaSenha(BaseModel):
    model_config = ConfigDict(extra='forbid')
    new_password: NovaSenha
    new_password_confirm: str = Field(max_length=128)

    @model_validator(mode='after')
    def confere_confirmacao(self):
        if self.new_password != self.new_password_confirm:
            raise ValueError('A confirmação não confere com a nova senha.')
        return self


class ChangePassword(_ComNovaSenha):
    current_password: SenhaAtual


class ForgotPassword(BaseModel):
    model_config = ConfigDict(extra='forbid')
    email: EmailStr = Field(max_length=254)

    @field_validator('email')
    @classmethod
    def normalize_email(cls, value):
        return value.lower()


class ResetPassword(_ComNovaSenha):
    # token_urlsafe(32) = 43 caracteres; o formato é conferido antes de qualquer consulta.
    token: str = Field(min_length=20, max_length=128, pattern=r'^[A-Za-z0-9_-]+$')


class ConfirmPassword(BaseModel):
    model_config = ConfigDict(extra='forbid')
    password: SenhaAtual


class DeleteAccount(ConfirmPassword):
    # Confirmação explícita da perda da coleção (marcada na tela de exclusão).
    confirm_loss: Literal[True]
