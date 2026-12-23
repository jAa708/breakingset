"""Section 4: randomness without order. A uniform number is a pure function of who asks for it."""
import math

MASK = 0xFFFFFFFF


def imul(a, b):
    """32-bit multiplication, kept unsigned."""
    return ((a & MASK) * (b & MASK)) & MASK


def mix(h):
    h &= MASK
    h ^= h >> 16
    h = imul(h, 0x85EBCA6B)
    h ^= h >> 13
    h = imul(h, 0xC2B2AE35)
    h ^= h >> 16
    return h


def u(seed, path, stream, k):
    h = mix((seed & MASK) ^ 0x9E3779B9)
    h = mix(imul(h ^ (path & MASK), 0x9E3779B1))
    h = mix(imul(h ^ (stream & MASK), 0x85EBCA77))
    h = mix(imul(h ^ (k & MASK), 0xC2B2AE3D))
    return (h + 0.5) / 4294967296


# Acklam's rational approximation of the inverse normal, standard coefficients.
# The Halley refinement is NOT applied (QUESTIONS.md, R1).
A = (-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
     1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00)
B = (-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
     6.680131188771972e+01, -1.328068155288572e+01)
C = (-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
     -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00)
D = (7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
     3.754408661907416e+00)
P_LOW = 0.02425


def z(p):
    if not 0.0 < p < 1.0:
        raise ValueError("z needs 0 < u < 1")
    if p < P_LOW:
        q = math.sqrt(-2.0 * math.log(p))
        return ((((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5])
                / ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1.0))
    if p > 1.0 - P_LOW:
        q = math.sqrt(-2.0 * math.log(1.0 - p))
        return (-(((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5])
                / ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1.0))
    q = p - 0.5
    r = q * q
    return ((((((A[0] * r + A[1]) * r + A[2]) * r + A[3]) * r + A[4]) * r + A[5]) * q
            / (((((B[0] * r + B[1]) * r + B[2]) * r + B[3]) * r + B[4]) * r + 1.0))
